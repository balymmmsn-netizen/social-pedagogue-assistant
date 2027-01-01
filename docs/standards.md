# Standards: a self-assessment

Written by the maintainers in January 2027. **No outside body has reviewed or certified this project.** The assessment shows where it stands and what is missing.

## Digital Public Goods Standard

The [Digital Public Goods Standard](https://digitalpublicgoods.net/standard) describes open software that can be adopted safely across countries. The project has not been submitted to the registry.

| Indicator | State | Evidence and gaps |
| --- | --- | --- |
| 1. SDG relevance | Partly | Intended to support targets 4.5 and 4.a (access to education for vulnerable children, safe schools), 16.2 (ending violence against children) and 16.6 (accountable institutions). There is no evidence of effect yet. |
| 2. Open licensing | Met | Code under the [MIT License](../LICENSE), typeface under the [OFL](../assets/fonts/OFL.txt) |
| 3. Clear ownership | Partly | The maintainer is named and contributors keep their copyright. There is no legal entity. |
| 4. Platform independence | Met | Runs in any current browser and has no required service or paid component |
| 5. Documentation | Met | User guides in three languages, method, data format and architecture |
| 6. Mechanism for extracting data | Met | JSON with a public schema, and CSV |
| 7. Privacy and applicable laws | Partly | Designed to hold no personal data, see [privacy](privacy.md). No lawyer has reviewed it. |
| 8. Standards and best practices | Partly | WCAG 2.2, ISO 8601, JSON Schema, Office Open XML, content security policy. No outside audit. |
| 9A. Data privacy and security | Met | No free text, no network access, no server |
| 9B. Inappropriate and illegal content | Not applicable | Users cannot publish or share content in the app |
| 9C. Protection from harassment | Not applicable | Users cannot contact each other in the app. The project space follows a [code of conduct](../CODE_OF_CONDUCT.md). |

## Engineering practice

| Practice | State |
| --- | --- |
| Automated tests on every change, in three browser engines | In place |
| Static security analysis (CodeQL) and dependency updates (Dependabot) | In place |
| No runtime dependencies; build tools pinned by a lock file, CI actions pinned by commit | In place |
| Semantic versioning and a changelog | In place |
| Releases with a checksum | Prepared. A workflow attaches the files when the maintainer publishes a release. |
| A private way to report security problems | In place once the maintainer turns on private reporting in the GitHub settings |
| More than one person who reviews and merges changes | Missing |
| Review of Kazakh, Russian and English texts by independent practitioners | Missing |
| Evaluation with users | Missing, see the [pilot protocol](pilot.md) |
