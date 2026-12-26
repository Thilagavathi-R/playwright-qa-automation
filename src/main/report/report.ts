import { DataTable } from "@cucumber/cucumber";
import { DateTime } from "mssql";
import { userInfo } from "os";
import { format } from "path";
import { version } from "winston";
import { logger } from "../DefectMapping/services/loggerService";
 
const report = require("multiple-cucumber-html-reporter");
 
try {
    report.generate({
        jsonDir: "./src/reports",
        reportPath: "test-results/reports/",
        reportName: "Playwright Automation Report",
        pageTitle: "Automation Report",
        displayDuration: true,
        metadata: {
            browser: {
                name: "chromium" ,
                version: "123",
            },
            device: "Thilaga",
            platform: {
                name: "Windows",
                version: "11",
            },
            metadata: [
                { name: "Environment", value: "QA Environmental" },
               
              ],
        },
        customData: {
            title: "Test Information",
            data: [
                { label: "Project", value: "EIP4.O"},
                { label: "Release", value: "1" },
                { label: "Cycle", value: "Smoke" },
                { label: "Execution Start Time", value: (new Date)},
                { label: "Execution End Time", value: (new Date)}
            ],
        },
       
    });
} catch (err) {
    logger.error(`Saving order failed: ${err}`);
    throw err;
}