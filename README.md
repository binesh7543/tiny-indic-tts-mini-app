Large Technology Model Bot

Telegram Bot: "@Largetechnologymodel_bot" (https://t.me/Largetechnologymodel_bot)

Platform: Telegram Serverless (Beta)
Development: GitHub + Telegram Serverless CLI
Project Status: Initial functionality tested; GitHub Actions deployment setup in progress.

1. Project Overview

This repository contains the code for "@Largetechnologymodel_bot", built using Telegram Serverless.

The goal is to run bot-related logic, Mini App interactions, and database operations directly through Telegram Serverless, without maintaining a separate application server for these tested functions.

GitHub will be used to maintain the source code and automate deployments.

2. Functions Tested Successfully

2.1 Mini App

- A basic HTML Mini App is served from the "public/" directory.
- The Mini App includes a Click Me button.
- Telegram Web App JavaScript is loaded using the official Telegram script.
- Clicking the button calls the "hello" Serverless endpoint.
- The endpoint's response is displayed in the Mini App.

2.2 Serverless Endpoint

File: "tgcloud/endpoints/hello.js"

The "hello" endpoint:

- Receives requests from the Mini App.
- Reads the Telegram user from "ctx.initData.user".
- Calls a function from the project's Library.
- Sends a Telegram message using the Serverless SDK.
- Returns a result to the Mini App.

2.3 Library Function

File: "tgcloud/lib/greeting.js"

The library exports:

export function getGreeting() {
  return 'Hello from Library!';
}

The endpoint imports and executes this function successfully.

2.4 Telegram Messaging

The endpoint uses the SDK's "api.sendMessage()" method to send a message to the current Telegram user.

Verified output:

"Hello from Library!"

2.5 Database

File: "tgcloud/schema.js"

A SQLite database table named "db_tests" has been defined and migrated successfully.

Table structure:

Column| Purpose
"id"| Automatically generated record ID
"message"| Stores the message text

The endpoint inserts a record and reads it back using the database query API.

Verified output in Telegram chat:

"Hello from Library! (DB ID: 1)"

Verified output in Mini App:

"Database OK! ID: 1, Message: Hello from Library!"

These results confirm that the tested endpoint can insert and retrieve a database record.

3. Current Project Structure

largetechnologymodel-bot/
├── .github/
│   └── workflows/
│       └── deploy.yml
├── public/
│   └── index.html
├── tgcloud/
│   ├── handlers/
│   │   └── message.js
│   ├── endpoints/
│   │   └── hello.js
│   ├── lib/
│   │   └── greeting.js
│   └── schema.js
├── docs/
│   └── tgcloud-sdk.md
├── package.json
├── tgcloud.jsonc
└── README.md

This is the intended repository layout. Existing files should be checked before creating or replacing any file.

4. Deployment Plan

The intended deployment workflow uses GitHub Actions and the Telegram Serverless CLI.

Planned workflow:

1. Store project source files in GitHub.
2. Authenticate using the "TGCLOUD_TOKEN" repository secret.
3. Check the Telegram Serverless project status and revision.
4. Deploy the project using the CLI.
5. Review the deployment result in GitHub Actions logs.

The automatic deployment workflow is still being configured and must be tested before it is considered production-ready.

5. Security

- Never commit access tokens or secrets to the repository.
- Store the CLI access token in GitHub Actions repository secrets.
- Validate Telegram user context before performing user-specific operations.
- Review database migrations before applying schema changes.

6. Planned Development

Future work may include:

- Saving Telegram user information.
- Creating normal, premium, and admin user roles.
- Adding additional Library functions and endpoints.
- Expanding Mini App functionality.
- Automating deployment through GitHub Actions.

These are planned features, not yet confirmed as implemented.

7. Current Status

Component| Status
Mini App button and endpoint call| Tested
Library function| Tested
Telegram message sending| Tested
SQLite schema and migration| Tested
Database insert and read-back| Tested
GitHub Actions automatic deployment| In progress

---

Project: Large Technology Model Bot
Telegram: @Largetechnologymodel_bot
