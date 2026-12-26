const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
 
const REPORT_DIR = __dirname;
const REPORT_OUTPUT_DIR = path.join("src", "reports");
const CUCUMBER_JSON = path.join(REPORT_OUTPUT_DIR, "cucumber-report.json");
const EXEC_TIMING_JSON = path.join(REPORT_OUTPUT_DIR, "execution-timing.json");
const TEMPLATE_HTML = path.join(REPORT_DIR, "FullDashboard.html");
const OUTPUT_HTML = path.join(REPORT_OUTPUT_DIR, "Automation_report.html");
const DEFECT_MAPPING_JSON = path.join("src", "main", "DefectMapping", "defect-mapping.json");
const SCREENSHOTS_DIR = path.join(REPORT_OUTPUT_DIR, "screenshots");
const DEFAULT_ATTACHMENT_MAX_BYTES = 20 * 1024 * 1024;
 
function safeReadJSON(p) {
  if (!fs.existsSync(p)) return null;
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

function resolveAttachmentMaxBytes() {
  const raw = process.env.AZURE_DEVOPS_ATTACHMENT_MAX_BYTES || process.env.REPORT_ATTACHMENT_MAX_BYTES || "";
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_ATTACHMENT_MAX_BYTES;
}

function formatDuration(totalMilliseconds) {
  const safeTotalMilliseconds = Math.max(0, Number(totalMilliseconds) || 0);
  const totalSeconds = Math.floor(safeTotalMilliseconds / 1000);
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;

  return {
    text: `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`,
    totalSeconds
  };
}

function getIgnoredApiHosts() {
  const fromEnv = String(process.env.API_STATS_IGNORE_HOSTS || "")
    .split(/[;,]/)
    .map(v => v.trim().toLowerCase())
    .filter(Boolean);

  return [
    "dc.services.visualstudio.com",
    "browser.events.data.microsoft.com",
    "js.monitor.azure.com",
    ...fromEnv
  ];
}

function shouldIncludeApiUrl(url) {
  if (!url) return false;
  if (String(url).startsWith("data:") || String(url).startsWith("blob:")) return false;
  try {
    const parsed = new URL(String(url));
    return !getIgnoredApiHosts().includes(parsed.hostname.toLowerCase());
  } catch (e) {
    return true;
  }
}
 
function normalizeTag(t) {
  return (t && (t.name || t)).toString();
}
 
function toStatusKey(statusRaw) {
  const s = String(statusRaw || "").toLowerCase();
  if (s.includes("pass")) return "pass";
  if (s.includes("fail")) return "fail";
  return "skip";
}
 
function isRealScenarioStep(step) {
  const k = (step.keyword || "").toLowerCase();
  return !k.includes("before") && !k.includes("after") && !k.includes("background");
}
 
function createErrorHash(text) {
  return crypto
    .createHash("sha256")
    .update(String(text || "").trim().replace(/\s+/g, " "))
    .digest("hex");
}

function createApiDefectKey(api) {
  const seed = [
    api.scenarioName || "",
    api.method || "",
    api.url || "",
    String(api.statusCode || "")
  ].join("|");

  return `API::${createErrorHash(seed)}`;
}

function resolveTestType(tags) {
  if (tags.some(tag => /api/i.test(tag))) return "API";
  if (tags.some(tag => /ui|web/i.test(tag))) return "UI";
  return "UI";
}

function getExpectedResult(scenarioDescription, failedSteps) {
  if (scenarioDescription) return scenarioDescription.trim();
  if (failedSteps.length) {
    return `The step should complete successfully: ${failedSteps[0].text}`;
  }
  return "The scenario should complete successfully without errors.";
}

function normalizeForComparison(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function toCompactKey(value) {
  return normalizeForComparison(value).replace(/\s+/g, "");
}

function toTokens(value) {
  return normalizeForComparison(value)
    .split(/\s+/)
    .filter(token => token.length >= 3);
}

function scoreScreenshotMatch(fileName, scenarioName, featureName) {
  const normalizedFileName = normalizeForComparison(fileName);
  const compactFileName = toCompactKey(fileName);
  const scenarioCompact = toCompactKey(scenarioName);
  const featureCompact = toCompactKey(featureName);
  const scenarioTokens = toTokens(scenarioName);
  const featureTokens = toTokens(featureName);

  let score = 0;

  if (scenarioCompact && compactFileName.includes(scenarioCompact)) {
    score += 100;
  }

  if (featureCompact && compactFileName.includes(featureCompact)) {
    score += 25;
  }

  for (let i = 0; i < scenarioTokens.length; i++) {
    if (normalizedFileName.includes(scenarioTokens[i])) {
      score += 10;
    }
  }

  for (let i = 0; i < featureTokens.length; i++) {
    if (normalizedFileName.includes(featureTokens[i])) {
      score += 3;
    }
  }

  return score;
}

function findScreenshotForScenario(scenarioName, featureName, usedScreenshotPaths) {
  try {
    if (!fs.existsSync(SCREENSHOTS_DIR)) {
      return null;
    }

    const candidates = fs.readdirSync(SCREENSHOTS_DIR)
      .filter(file => /\.(png|jpg|jpeg)$/i.test(file))
      .map(file => {
        const fullPath = path.join(SCREENSHOTS_DIR, file);
        const stats = fs.statSync(fullPath);
        return {
          file,
          path: fullPath,
          score: scoreScreenshotMatch(file, scenarioName, featureName),
          mtimeMs: stats.mtimeMs
        };
      })
      .filter(candidate => candidate.score > 0)
      .filter(candidate => !usedScreenshotPaths.has(candidate.path))
      .sort((left, right) => {
        if (right.score !== left.score) {
          return right.score - left.score;
        }

        return right.mtimeMs - left.mtimeMs;
      });

    if (!candidates.length) {
      return null;
    }

    usedScreenshotPaths.add(candidates[0].path);
    return candidates[0].path;
  } 
  catch (err) {
    logger.error(`Warning: Could not access screenshots directory: ${err}`);
    throw err;
  }
}

function getScreenshotAsBase64(screenshotPath) {
  try {
    if (!screenshotPath || !fs.existsSync(screenshotPath)) {
      return null;
    }
    
    const buffer = fs.readFileSync(screenshotPath);
    const ext = path.extname(screenshotPath).toLowerCase();
    const mimeType = ext === '.png' ? 'image/png' : 'image/jpeg';
    
    return {
      data: buffer.toString('base64'),
      dataUrl: `data:${mimeType};base64,${buffer.toString('base64')}`,
      mimeType,
      fileName: path.basename(screenshotPath)
    };
  } catch (err) {
    logger.err(`Warning: Could not read screenshot file ${screenshotPath}:${err}`);
    return null;
  }
}

function resolveScreenshotPath(screenshotPath) {
  if (!screenshotPath) {
    return null;
  }

  if (fs.existsSync(screenshotPath)) {
    return screenshotPath;
  }

  const candidatePath = path.join(SCREENSHOTS_DIR, path.basename(String(screenshotPath)));
  return fs.existsSync(candidatePath) ? candidatePath : null;
}

function findAttachments(step) {
  const emb = step.embeddings || step.attachments || [];
  const attachmentInfo = {
    screenshot: null,
    screenshotData: null,
    screenshotMediaType: null,
    screenshotPath: null,
    apiStats: []
  };

  for (const a of emb) {
    const mediaType = a.media?.type || a.mime_type || a.contentType || "";

    if (a.data && mediaType.includes("image") && !attachmentInfo.screenshot) {
      attachmentInfo.screenshot = `data:${mediaType};base64,${a.data}`;
      attachmentInfo.screenshotData = a.data;
      attachmentInfo.screenshotMediaType = mediaType;
    }

    if (a.data && mediaType.includes("text")) {
      const decodedText = Buffer.from(a.data, "base64").toString("utf8");
      if (decodedText.startsWith("SCREENSHOT_PATH::")) {
        attachmentInfo.screenshotPath = resolveScreenshotPath(decodedText.replace("SCREENSHOT_PATH::", "").trim());
      } else if (decodedText.startsWith("API_STATS::")) {
        try {
          const apiStats = JSON.parse(decodedText.replace("API_STATS::", "").trim());
          if (Array.isArray(apiStats)) {
            attachmentInfo.apiStats = attachmentInfo.apiStats.concat(apiStats);
          }
        } catch (err) {
          logger.err(`Warning: Could not parse API stats attachment: ${err}`);
        }
      }
    }

    if (!attachmentInfo.screenshotPath && a.fileName) {
      attachmentInfo.screenshotPath = resolveScreenshotPath(a.fileName);
    }
  }

  return attachmentInfo;
}
 
function parseCucumber(json) {
  const features = Array.isArray(json) ? json : [json];
  const cucumberStats = fs.existsSync(CUCUMBER_JSON) ? fs.statSync(CUCUMBER_JSON) : null;
  let fallbackBaseTime = cucumberStats ? cucumberStats.mtimeMs : Date.now();
  const execTiming = safeReadJSON(EXEC_TIMING_JSON);
  if (execTiming && execTiming.startTime) {
    fallbackBaseTime = execTiming.startTime;
  }
 
  const summary = {
    features: { pass: 0, fail: 0, skip: 0 },
    scenarios: { pass: 0, fail: 0, skip: 0 },
    steps: { pass: 0, fail: 0, skip: 0 },
    runStart: null,
    runEnd: null,
    totalDuration: null,
    runStartIso: null,
    runEndIso: null,
    runStartMs: null,
    runEndMs: null,
    totalDurationSeconds: 0
  };
 
  const featureData = [];
  const tagMap = {};
  const usedScreenshotPaths = new Set();
  const apiStatsRecords = [];
 
  let runStart = Number.MAX_VALUE;
  let runEnd = 0;
  let fallbackCursor = fallbackBaseTime;
  for (const feature of features) {
    const featureName = feature.name || "Unnamed Feature";
    const featureTags = (feature.tags || []).map(normalizeTag);
 
    for (const scenario of feature.elements || []) {
      const scenarioName = scenario.name || "Unnamed Scenario";
      const scenarioTags = (scenario.tags || []).map(normalizeTag);
      const allTags = [...new Set([...featureTags, ...scenarioTags])];
 
      let scenarioStatus = "Pass";
      let scenarioDurationNs = 0;
      const steps = [];
      const failureErrors = [];
      const failedSteps = [];
      const scenarioApiStats = [];
      let screenshot = null;
      let screenshotData = null;
      let screenshotMediaType = null;
      let screenshotPath = null;

      for (const step of scenario.steps || []) {
        const attachmentInfo = findAttachments(step);

        screenshot = screenshot || attachmentInfo.screenshot;
        screenshotData = screenshotData || attachmentInfo.screenshotData;
        screenshotMediaType = screenshotMediaType || attachmentInfo.screenshotMediaType;
        screenshotPath = screenshotPath || attachmentInfo.screenshotPath;
        if (attachmentInfo.apiStats && attachmentInfo.apiStats.length) {
          scenarioApiStats.push(...attachmentInfo.apiStats);
        }

        if (!isRealScenarioStep(step)) continue;

        const status = toStatusKey(step.result?.status);
        const durationNs = step.result?.duration || 0;
        const errorMsg = step.result?.error_message || null;

        summary.steps[status]++;
        scenarioDurationNs += durationNs;

        if (status === "fail") {
          scenarioStatus = "Fail";
          failedSteps.push({
            keyword: step.keyword || "",
            name: step.name || "",
            text: `${step.keyword || ""} ${step.name || ""}`.trim()
          });
          if (errorMsg) failureErrors.push(errorMsg);
        }

        steps.push({
          status,
          text: `${step.keyword || ""} ${step.name || ""}`.trim(),
          duration: (durationNs / 1e9).toFixed(2) + "s",
          errorMessage: errorMsg,
          screenshot: attachmentInfo.screenshot,
          screenshotPath: attachmentInfo.screenshotPath
        });
      }
 
      
      summary.scenarios[toStatusKey(scenarioStatus)]++;
 
      const explicitStart = scenario.start_timestamp
        ? new Date(scenario.start_timestamp).getTime()
        : null;
      const start = Number.isFinite(explicitStart) ? explicitStart : fallbackCursor;
 
      const end = start + scenarioDurationNs / 1e6;
      if (!Number.isFinite(explicitStart)) {
        fallbackCursor = end;
      }
 
      runStart = Math.min(runStart, start);
      runEnd = Math.max(runEnd, end);
 
      const failureSummary = failureErrors.join("\n").trim();
      const expectedResult = getExpectedResult(scenario.description, failedSteps);
      const errorHash = createErrorHash(failureSummary);

      // For failed scenarios, try to find screenshot from filesystem
      if (scenarioStatus === "Fail" && !screenshot) {
        const foundScreenshotPath = findScreenshotForScenario(scenarioName, featureName, usedScreenshotPaths);
        if (foundScreenshotPath) {
          const screenshotInfo = getScreenshotAsBase64(foundScreenshotPath);
          if (screenshotInfo) {
            screenshot = screenshotInfo.dataUrl;
            screenshotData = screenshotInfo.data;
            screenshotMediaType = screenshotInfo.mimeType;
            screenshotPath = foundScreenshotPath;
          }
        }
      }

      const row = {
        name: featureName,
        scenarioName,
        status: scenarioStatus,
        time: new Date(start).toLocaleString(),
        timeIso: new Date(start).toISOString(),
        startMs: start,
        endMs: end,
        duration: (scenarioDurationNs / 1e9).toFixed(2) + "s",
        tags: allTags,
        steps,
        failureSummary,
        expectedResult,
        screenshot,
        screenshotPath,
        apiStats: scenarioApiStats,
        defectKey: `${scenarioName}::${errorHash}`,
        defectPayload: {
          defectKey: `${scenarioName}::${errorHash}`,
          testName: scenarioName,
          feature: featureName,
          scenario: scenarioName,
          stepsExecuted: steps.map(step => ({
            status: step.status,
            text: step.text,
            duration: step.duration
          })),
          failedSteps,
          errorMessage: failureSummary,
          stackTrace: failureSummary,
          screenshotPath,
          screenshotData,
          screenshotMediaType,
          expectedResult,
          testType: resolveTestType(allTags),
          tags: allTags,
          apiStats: scenarioApiStats
        }
      };
 
      featureData.push(row);
      apiStatsRecords.push(...scenarioApiStats.map(api => {
        const enriched = {
          ...api,
          feature: featureName,
          scenarioName
        };
        enriched.defectKey = createApiDefectKey(enriched);
        return enriched;
      }));
 
      allTags.forEach(tag => {
        if (!tagMap[tag]) tagMap[tag] = [];
        tagMap[tag].push(row);
      });
    }
  }
 
  // Feature summary
  const featureStatus = {};
  featureData.forEach(f => {
    if (!featureStatus[f.name]) featureStatus[f.name] = false;
    if (f.status === "Fail") featureStatus[f.name] = true;
  });
 
  Object.values(featureStatus).forEach(failed =>
    failed ? summary.features.fail++ : summary.features.pass++
  );
 
  // Run timing — prefer actual execution timing from hooks if available
  if (execTiming && execTiming.endTime && (!runEnd || execTiming.endTime > runEnd)) {
    runEnd = execTiming.endTime;
  }
  if (runStart < Number.MAX_VALUE) {
    const runStartDate = new Date(runStart);
    const runEndDate = new Date(runEnd);
    const durationInfo = formatDuration(runEnd - runStart);
 
    summary.runStart = runStartDate.toLocaleString();
    summary.runEnd = runEndDate.toLocaleString();
    summary.runStartIso = runStartDate.toISOString();
    summary.runEndIso = runEndDate.toISOString();
    summary.runStartMs = runStart;
    summary.runEndMs = runEnd;
    summary.totalDuration = durationInfo.text;
    summary.totalDurationSeconds = durationInfo.totalSeconds;
  }
 
  const filteredApiStats = apiStatsRecords.filter(api => shouldIncludeApiUrl(api.url));

  const totalApiCalls = filteredApiStats.length;
  const totalApiTime = filteredApiStats.reduce((sum, api) => sum + (Number(api.responseTimeMs) || 0), 0);
  const slowestApi = filteredApiStats.reduce((slowest, api) => {
    if (!slowest || Number(api.responseTimeMs) > Number(slowest.responseTimeMs)) {
      return api;
    }
    return slowest;
  }, null);
  const failedApiCount = filteredApiStats.filter(api => Number(api.statusCode) < 200 || Number(api.statusCode) >= 300).length;

  summary.api = {
    totalCalls: totalApiCalls,
    avgResponseTimeMs: totalApiCalls ? Math.round(totalApiTime / totalApiCalls) : 0,
    slowestApi: slowestApi ? slowestApi.url : null,
    slowestApiTimeMs: slowestApi ? Number(slowestApi.responseTimeMs) : 0,
    failedCount: failedApiCount
  };

  return { dashboardSummary: summary, featureData, tagMap, apiStatsRecords: filteredApiStats };
}
 
(function main() {
  const cucumber = safeReadJSON(CUCUMBER_JSON);
  const parsed = parseCucumber(cucumber || []);
  const defectMappings = safeReadJSON(DEFECT_MAPPING_JSON) || {};
  const defectApiConfig = {
    baseUrl: process.env.REPORT_DEFECT_API_BASE_URL || "http://127.0.0.1:3050"
  };
 
  // Generate current timestamp for report generation time
  const reportGeneratedTime = new Date().toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });
  
  // Add 1 second for detail time stamp to match original behavior
  const detailTime = new Date(Date.now() + 1000).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });
 
  let html = fs.readFileSync(TEMPLATE_HTML, "utf8");

  html = html.replace("/*__SUMMARY_DATA__*/", JSON.stringify(parsed.dashboardSummary, null, 2));
  html = html.replace("/*__FEATURE_DATA__*/", JSON.stringify(parsed.featureData, null, 2));
  html = html.replace("/*__TAG_DATA__*/", JSON.stringify(parsed.tagMap, null, 2));
  html = html.replace("/*__API_STATS_DATA__*/", JSON.stringify(parsed.apiStatsRecords, null, 2));
  html = html.replace("/*__DEFECT_MAPPINGS__*/", JSON.stringify(defectMappings, null, 2));
  html = html.replace("/*__DEFECT_API_CONFIG__*/", JSON.stringify(defectApiConfig, null, 2));

  const reportMeta = {
    fileName: path.basename(OUTPUT_HTML),
    sizeBytes: Buffer.byteLength(html, "utf8"),
    maxAttachmentBytes: resolveAttachmentMaxBytes()
  };
  html = html.replace("/*__REPORT_META__*/", JSON.stringify(reportMeta, null, 2));
  
  // Replace JavaScript variable assignments with JSON strings
  html = html.replace(/const reportTimestamp\s*=\s*\/\*__REPORT_TIMESTAMP__\*\//g, `const reportTimestamp = ${JSON.stringify(reportGeneratedTime)}`);
  html = html.replace(/const detailTimestamp\s*=\s*\/\*__DETAIL_TIMESTAMP__\*\//g, `const detailTimestamp = ${JSON.stringify(detailTime)}`);
  
  // Replace HTML content with direct timestamp values (no quotes)
  html = html.replace(/>\s*\/\*__REPORT_TIMESTAMP__\*\//g, `>${reportGeneratedTime}`);
  html = html.replace(/>\s*\/\*__DETAIL_TIMESTAMP__\*\//g, `>${detailTime}`);
 
  // Ensure output directory exists
  fs.mkdirSync(REPORT_OUTPUT_DIR, { recursive: true });

  // Remove any existing HTML reports in the output directory except the intended output file
  try {
    const outputBase = path.basename(OUTPUT_HTML);
    if (fs.existsSync(REPORT_OUTPUT_DIR)) {
      const files = fs.readdirSync(REPORT_OUTPUT_DIR);
      for (const f of files) {
        if (f.toLowerCase().endsWith('.html') && f !== outputBase) {
          try {
            fs.unlinkSync(path.join(REPORT_OUTPUT_DIR, f));
          } catch (e) {
            logger.err(`Warning: Could not remove old report ${f}: ${e}`);
          }
        }
      }
    }
  } catch (e) {
    logger.err(`Warning: Could not cleanup old reports: ${e}`);
  }

  fs.writeFileSync(OUTPUT_HTML, html);
  console.log("✅ Dashboard Generated Successfully");
 
  
})();
