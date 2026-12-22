// GET /api/text-jobs — admin list of recent TextJobs (text-generation/t-016).
// Admin rows also carry the request summary the Text Manager reuses (t-022).
import { defineEventHandler, getQuery, setResponseHeader } from "h3";
import prisma from "../../utils/prisma";
import { errorHandler } from "../../utils/error";
import { requireAdminApiUser } from "../../utils/authGuard";
import { viewerShowsMature } from "../../utils/contentAccess";
import { SERENDIPITY_MATURE_CHAT_PREFIX } from "@/utils/serendipityChatPreset";
import {
  TEXT_JOB_STATUSES,
  adminTextJobRequest,
  publicTextJob,
} from "../../utils/textJobContract";

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireAdminApiUser(event);
    setResponseHeader(event, "Cache-Control", "private, no-store");
    const query = getQuery(event);
    const status =
      typeof query.status === "string" &&
      (TEXT_JOB_STATUSES as readonly string[]).includes(query.status)
        ? query.status
        : undefined;
    const requested = Number(query.limit);
    const take =
      Number.isSafeInteger(requested) && requested > 0
        ? Math.min(requested, 100)
        : 50;
    const jobs = await prisma.textJob.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(!viewerShowsMature(auth.user)
          ? {
              OR: [
                { idempotencyKey: null },
                {
                  NOT: {
                    idempotencyKey: {
                      startsWith: SERENDIPITY_MATURE_CHAT_PREFIX,
                    },
                  },
                },
              ],
            }
          : {}),
      },
      orderBy: { id: "desc" },
      take,
    });
    return {
      success: true,
      data: {
        jobs: jobs.map((job) => {
          const request = adminTextJobRequest(job.request);
          return {
            ...publicTextJob(job),
            request,
            canRestart:
              job.userId === auth.user.id &&
              job.idempotencyKey === null &&
              (job.status === "FAILED" || job.status === "CANCELLED") &&
              Boolean(request?.prompt.trim()),
          };
        }),
      },
      statusCode: 200,
    };
  } catch (error) {
    const handled = errorHandler(error);
    const statusCode = handled.statusCode || 500;
    event.node.res.statusCode = statusCode;
    return {
      success: false,
      message: handled.message || "Failed to list TextJobs.",
      statusCode,
    };
  }
});
