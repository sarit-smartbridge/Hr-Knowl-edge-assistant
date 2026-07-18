# SmartBridge HR Knowledge Assistant

Next.js frontend for the Zaby agent `hr-knowledge-assistant`, based on the Zaby AIUI starter architecture. It keeps the tenant API key on the server, mints a short-lived runtime token, and streams a run from the deployed HR agent.

## Configure

1. Copy `.env.example` to `.env.local`.
2. Set `ZABY_API_KEY` to a Zaby API key with managed-agent discovery and runtime-token permissions.
3. Set `ZABY_EXTERNAL_APP_ID` to an active Zaby external app that is bound to the HR agent deployment.
4. Confirm `ZABY_AGENT_DEPLOYMENT_ID` matches the current active deployment in Zaby.
5. Assign a quota policy to the external app/deployment binding in Zaby. Runtime
   tokens without a `quotaPolicyId` cannot start a run.

Never commit `.env.local`.

## Run

```bash
npm install
npm run dev
```

Open http://localhost:3010.

## Validate

```bash
npm run check-types
npm run build
```
