# Model installs

A finished 3D model (GLB) passes through here on its way to Holodeck's 3D
assets folder. The whole route, and how to send a model, is in Conductor's
`ops/home-server/MODEL-INSTALLS.md`.

| Route                                     | Who                   | What                                                        |
| ----------------------------------------- | --------------------- | ----------------------------------------------------------- |
| `PUT /api/model-installs/:sha256`         | anyone with the bytes | the model, with its file name URL-encoded in `X-Model-Name` |
| `GET /api/model-installs/:sha256`         | anyone with the hash  | `unknown`, `waiting`, `installed` or `refused`              |
| `GET /api/model-installs`                 | kr-download           | what is waiting                                             |
| `GET /api/model-installs/:sha256/file`    | kr-download           | the bytes                                                   |
| `POST /api/model-installs/:sha256/result` | kr-download           | `installed` or `refused`; the bytes are deleted             |

The upload needs no sign-in because it cannot bring in anything new: Conductor's
`main` branch has to hold a record with that SHA-256 and size, and only bytes
that match both are kept. Up to 64 MiB each, 24 waiting, two arriving at once.

Files wait in `PRIVATE_PATH/model-installs`, which no public route serves, and
only a small status entry stays behind. The status answer never says a name.

`MODEL_INSTALLS_OPEN` in `server/utils/modelInstalls.ts` opens or closes all
five routes. While it is `false` they answer 503.
