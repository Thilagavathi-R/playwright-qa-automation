# API testing

API scenarios use the existing Cucumber runner and Axios dependency. Add `@api`
to a scenario or feature so the browser setup hook is skipped; UI scenarios and
their browser setup remain unchanged.

```gherkin
@api
Scenario: Read a resource from the API
  Given the API base URL is "https://api.example.test/v1"
  And the API request header "Authorization" uses environment variable "API_TOKEN"
  When I send a GET API request to "/resources/123"
  Then the API response status should be 200
  And the API response JSON property "id" should equal "123"
```

For JSON request bodies, set the body before sending the request:

```gherkin
@api
Scenario: Create a resource through the API
  Given the API base URL is "https://api.example.test/v1"
  And the API request body is
    """
    {"name":"example"}
    """
  When I send a POST API request to "/resources"
  Then the API response status should be 201
  And the API response JSON property "name" should equal "example"
```

Headers can also be set directly with `the API request header "name" is "value"`.
The response property assertion supports nested paths such as `"data.id"`.
Expected values are parsed as JSON when valid, so numbers, booleans, `null`,
arrays, and objects can be checked as well as strings. Each scenario has its own
request and response state.

Run API scenarios with:

```powershell
npx cucumber-js --config cucumber.json --tags "@api"
```

Set any required environment variables (for example `API_TOKEN`) in the local
test environment; do not put credentials in feature files.
