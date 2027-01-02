import { requireMachineUser } from './authGuard'
import { errorHandler } from './error'
import { createModelInstallRoutes } from './modelInstallRoutes'
import {
  MODEL_INSTALLS_OPEN,
  modelInstallRoot,
  recordedModelBytes,
} from './modelInstalls'

export const modelInstallRoutes = createModelInstallRoutes({
  open: MODEL_INSTALLS_OPEN,
  root: modelInstallRoot,
  recordedBytes: recordedModelBytes,
  authorizeMachine: requireMachineUser,
  error: errorHandler,
})
