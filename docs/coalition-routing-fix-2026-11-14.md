# Coalition routing: diagnosis and proposed fix

## Diagnosis

- The eight recently added buildings were marked `entrance-unverified`, so Coalition had no destination routing coordinate. The UI could not calculate a distance or request a route.
- On November 14, 2026, a production walking-route request from Center Hall returned HTTP 502 with `PROVIDER_CONFIGURATION`: no production Valhalla endpoint is configured. A local loopback endpoint cannot be reached by Vercel.

## Prepared changes

- Use the UC San Diego Glass Center's published front-door coordinate as a named outdoor arrival point for Coalition. It is not represented as the entrance to room 117 or as an accessible route; classroom access from that door remains unverified. Source: https://glasscenter.ucsd.edu/about-us/index.html (checked 2026-11-14).
- Show straight-line distance and a speed-based direct-line time estimate. If the provider is unavailable, show the straight line with an explicit warning that it is not a walking route and may cross obstacles. Successful provider responses continue to render real walking geometry and instructions.
- Do not generate a fallback for invalid requests or when a provider says the destination is unroutable.
- Other new buildings without a verified arrival point continue to withhold directions.

## Remaining work

A real walking route requires an accessible hosted Valhalla endpoint and appropriate server-only Vercel configuration. The user says an endpoint exists; its location or URL is needed to validate and connect it. A straight-line estimate cannot replace network-based walking directions. Do not publish the change or alter production configuration before the agreed review and approval.
