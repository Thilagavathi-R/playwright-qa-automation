# 🚀 Playwright QA Automation Portfolio

**Web UI Automation | API Testing | SQL Server Database Validation | Cucumber BDD**

A portfolio showcasing my approach to building maintainable QA automation using **Playwright, TypeScript, Cucumber BDD, and Microsoft SQL Server**. The repository organizes browser interactions, test data, database utilities, BDD scenarios, step definitions, and reporting into dedicated modules.

> **Portfolio note:** This README describes the intended testing scope alongside the folder structure currently present. Specific scenarios, npm commands, and CI features should be marked complete only when implemented and verified in this repository.

## 👩‍💻 About Me

Hi, I'm **Thilagavathi R**, a Software Tester focused on QA automation and enterprise application testing. I work with Playwright, TypeScript, Cucumber BDD, REST API validation, and SQL Server queries to test user-facing workflows and verify backend behavior.

My areas of interest include:
- Functional, smoke, and regression automation
- Positive and negative test scenarios
- UI, API, and database-level verification
- Reusable automation design and test data management

## 🛠️ Technology Stack

| Area | Technology / Approach |
| --- | --- |
| Browser automation | Playwright |
| Language | TypeScript |
| BDD | Cucumber and Gherkin |
| Automation design | Reusable browser, locator, and step-definition modules |
| API validation | REST requests and response assertions |
| Database validation | Microsoft SQL Server / SQL queries |
| Runtime and dependencies | Node.js and npm |
| Reports | Cucumber JSON, report generation script, execution artifacts |
| Version control | Git and GitHub |
| CI/CD target | GitHub Actions (configure when ready) |

## 📁 Current Repository Structure

```text
playwright-qa-automation/
├── node_modules/                 # Local dependencies (do not commit)
├── src/
│   ├── main/
│   │   ├── browser/              # Browser-related utilities
│   │   ├── database/             # Database connectivity/validation utilities
│   │   ├── report/               # Reporting utilities
│   │   └── testdata/             # Shared test data
│   ├── reports/                  # Generated reports
│   └── test/
│       ├── base/                 # Common test setup / base components
│       ├── data/                 # Test-specific data
│       ├── featuresfile/         # Cucumber .feature scenarios
│       ├── Hooks/                # Scenario setup and teardown
│       ├── Locater/              # UI locators
│       ├── Stepdefination/       # Gherkin step implementations
│       └── API_TESTING.md        # API testing documentation
├── test-results/                 # Test execution artifacts
├── .env                          # Local environment values (do not commit)
├── .gitignore
├── cucumber.json                 # Cucumber execution output
├── generateReport.js             # Report generation entry point
├── package.json                  # Dependencies and available npm scripts
└── tsconfig.json                 # TypeScript configuration
```

> Folder names and capitalization are shown exactly as in the current project. Paths on case-sensitive systems must use the same spelling, including `Locater`, `Stepdefination`, and `featuresfile`.

## 🧪 Testing Modules

### 1. Web UI Automation

**Testing scope:**
- Login and logout flows
- Positive and negative scenarios
- UI field, message, and navigation validation
- End-to-end business workflows
- Smoke and regression checks

**Illustrative Cucumber scenario:**

```gherkin
Feature: Login validation

  Scenario: User signs in with valid credentials
    Given the user is on the login page
    When the user signs in with valid credentials
    Then the dashboard should be displayed

  Scenario: User sees an error for invalid credentials
    Given the user is on the login page
    When the user signs in with invalid credentials
    Then an appropriate error message should be displayed
```

These steps are examples, not a claim that the exact step definitions already exist.

### 2. REST API Testing

**Testing scope:**
- GET, POST, PUT, and DELETE operations
- Status code and response body validation
- Positive and negative API cases
- JSON field and error-response checks
- Response-time checks where relevant

**Illustrative Playwright API example:**

```typescript
import { test, expect } from '@playwright/test';

test('GET user returns expected data', async ({ request }) => {
  const response = await request.get('https://jsonplaceholder.typicode.com/users/1');
  expect(response.status()).toBe(200);

  const body = await response.json();
  expect(body.id).toBe(1);
  expect(body.email).toBeTruthy();
});
```

This standalone example uses Playwright Test syntax; adapt it to the existing Cucumber step-definition approach if that is how your API scenarios run. See [`src/test/API_TESTING.md`](src/test/API_TESTING.md) for repository-specific API documentation.

### 3. SQL Server Database Validation

**Testing scope:**
- Database connectivity
- Record-level data verification
- UI-to-database and API-to-database comparisons
- Insert/update validation
- Stored procedure or business-rule result verification

**Example validation workflow:**
1. Perform an action in the application or call an API.
2. Capture the relevant document or record ID.
3. Query SQL Server using a parameterized query.
4. Compare returned values with the expected UI/API results.
5. Assert the result and close database resources.

**Illustrative SQL:**

```sql
-- Replace with a table and column names from your own safe test database.
SELECT DocumentId, Status
FROM dbo.TestDocuments
WHERE DocumentId = @DocumentId;
```

The table and columns above are placeholders, not actual schema details.

## 🏗️ Framework Design

| Component | Responsibility |
| --- | --- |
| `src/main/browser/` | Centralize browser setup and browser-related helpers |
| `src/test/Locater/` | Keep selectors separate from scenario logic |
| `src/test/featuresfile/` | Express scenarios in business-readable Gherkin |
| `src/test/Stepdefination/` | Connect Gherkin steps to TypeScript automation |
| `src/test/Hooks/` | Manage scenario setup, teardown, and failure handling |
| `src/test/base/` | Share common test setup and base behavior |
| `src/main/database/` | Organize SQL connectivity and validation logic |
| `src/main/testdata/`, `src/test/data/` | Separate shared and test-specific data |
| `src/main/report/`, `src/reports/` | Support reporting and report output |

This separation is intended to make tests easier to maintain as application pages, test cases, and data change.

## ✨ Framework Capabilities and Goals

- [x] Organized folders for browser, database, data, and reporting components
- [x] Dedicated Cucumber feature, hook, locator, and step-definition folders
- [x] API testing documentation file
- [x] Report generation script present in repository
- [ ] Verify and document screenshot-on-failure behavior
- [ ] Verify and document HTML report output path
- [ ] Verify browser lifecycle and environment switching implementation
- [ ] Configure and demonstrate GitHub Actions CI execution
- [ ] Add sample execution screenshots and anonymized results

> Checked items indicate visible repository structure, not proof of full runtime behavior. Update the checklist as functionality is demonstrated.

## ⚙️ Setup

### Prerequisites

- Node.js and npm
- Git
- VS Code or another TypeScript editor
- Access to a **non-production** SQL Server instance for database scenarios

### Install

```bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
cd YOUR_REPOSITORY
npm install
npx playwright install chromium
```

Replace `YOUR_USERNAME` and `YOUR_REPOSITORY` with the actual GitHub values.

### Environment configuration

Create a local `.env` using the variable names expected by your project. For example:

```dotenv
BASE_URL=https://example.test
TEST_USERNAME=replace_me
TEST_PASSWORD=replace_me
DB_SERVER=replace_me
DB_DATABASE=replace_me
DB_USERNAME=replace_me
DB_PASSWORD=replace_me
```

These are **illustrative names**; check your source code for the real keys. Never commit `.env`, passwords, tokens, internal server addresses, or customer data. Publish a sanitized `.env.example` instead.

## ▶️ Running Tests

Use the scripts **actually defined** in `package.json`:

```bash
npm run
```

If your `package.json` defines the following scripts, run them as shown:

```bash
npm run test:web
npm run test:api
npm run test:db
```

> **Important:** The three commands above are proposed command names, not verified scripts. Add or adjust them to match your actual Cucumber configuration before presenting them as working commands. Database tests also require valid `.env` settings and test database access.

## 📊 Reporting and Failure Analysis

The repository includes `generateReport.js`, `cucumber.json`, `src/reports/`, and `test-results/`.

A reporting workflow can capture:
- Scenario pass/fail results
- Failed step details
- Execution duration
- Failure screenshots, when hooks are configured
- HTML output, when the report generator is configured

To generate a report, inspect the inputs and outputs in `generateReport.js`, then document the verified command and final HTML report path here. Do not publish reports containing credentials, private URLs, or sensitive test data.

## 🔄 CI/CD with GitHub Actions

**Planned integration:** Run selected tests on pushes or pull requests using GitHub Actions, then publish sanitized test artifacts.

Suggested pipeline stages:
1. Check out the repository.
2. Set up Node.js and install dependencies (`npm ci` when a lockfile is committed).
3. Install required Playwright browsers.
4. Supply test-only secrets using GitHub Actions secrets.
5. Run the appropriate npm test script.
6. Upload test reports as workflow artifacts.

Database tests may require a self-hosted runner or secure connectivity to a dedicated test SQL Server. Do not expose an internal database publicly to enable CI.

## 🔍 End-to-End Validation Strategy

A strong example of my automation approach is **UI → API → Database validation**:

1. Create or update a test record through the web UI.
2. Validate the API response for the same record.
3. Query SQL Server to confirm persisted values and status.
4. Assert that all three layers agree.
5. Capture evidence when any assertion fails.

Use anonymized or synthetic records in public examples. Never include employer-specific endpoints, database schemas, or proprietary business data without authorization.

## 🗺️ Roadmap

- [ ] Add a complete, runnable web scenario with screenshots
- [ ] Add API CRUD examples and response assertions
- [ ] Add a parameterized SQL Server validation example
- [ ] Add cross-layer UI/API/DB validation
- [ ] Publish a sample HTML report with safe test data
- [ ] Add GitHub Actions workflow and build status badge
- [ ] Explore Appium-based mobile automation

## 🔐 Repository Safety

Before publishing this portfolio:
- Keep `node_modules/`, `.env`, and generated artifacts out of Git where appropriate.
- Replace real organization URLs, credentials, IDs, and customer data with safe examples.
- Verify that report screenshots do not expose private information.

## 👩‍💻 Author

**Thilagavathi R**  
Software Tester | QA Automation  
**Skills:** Playwright · TypeScript · Cucumber BDD · REST API Testing · SQL Server · Test Automation

- **GitHub:** https://github.com/Thilagavathi-R
- **LinkedIn:** https://www.linkedin.com/in/thilagavathi-r-129599251
- **Mail ID:** thilagavathiramasamy23@gmail.com

---

*This portfolio is maintained as a practical demonstration of automation framework design, test implementation, and quality engineering practices.*
