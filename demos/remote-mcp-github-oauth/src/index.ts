
import { env } from "cloudflare:workers";
import OAuthProvider from "@cloudflare/workers-oauth-provider";
import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler, getMcpAuthContext } from "agents/mcp/server";
import { GitHubHandler } from "./github-handler";
import { z } from "zod";
import { Decoder, Stream } from "@garmin/fitsdk";
import { unzipSync } from "fflate";

type Props = {
    login: string;
    name: string;
    email: string;
    accessToken: string;
};

function createServer() {
    const server = new McpServer({
        name: "Garmin Training",
        version: "1.0.0",
    });

    const props = getMcpAuthContext()?.props as Props | undefined;

    if (props?.login.toLowerCase() === "ap-code-76") {
        server.registerTool(
            "get_recent_activities",
            {
                description:
                    "Retrieve the user's ten most recent Garmin activities, including running, skiing, distance, duration, pace and heart rate.",
                annotations: {
                    readOnlyHint: true,
                    destructiveHint: false,
                    openWorldHint: true,
                },
            },
            async () => {
                const token = (env as Env & {
                    ACCESS_TOKEN: string
                }).ACCESS_TOKEN;

                if (!token) {
                    return {
                        isError: true,
                        content: [{
                            type: "text",
                            text: "Missing Garmin access configuration",
                        }],
                    };
                }

	const response = await (env as Env & {
    GARMIN_SERVICE: Fetcher
}).GARMIN_SERVICE.fetch(
    "https://garmin-training.arno-pae.workers.dev/",
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                        redirect: "manual",
                    },
                );

                if (!response.ok) {
                    return {
                        isError: true,
                        content: [{
                            type: "text",
                            text: `Garmin request failed: ${response.status}`,
                        }],
                    };
                }

                return {
                    content: [{
                        type: "text",
                        text: await response.text(),
                    }],
                };
            },
        );
    }

  
if (props?.login.toLowerCase() === "ap-code-76") {
    server.registerTool(
        "get_daily_health",
        {
            description: "Retrieve daily recovery data including HRV, resting heart rate, sleep, stress and Body Battery for up to 30 days.",
            inputSchema: z.object({
                startDate: z.string().describe("Start date YYYY-MM-DD"),
                endDate: z.string().describe("End date YYYY-MM-DD"),
            }),
            annotations: {
                readOnlyHint: true,
                destructiveHint: false,
                openWorldHint: true,
            },
        },
        async ({ startDate, endDate }) => {
            const bindings = env as Env & {
                GARMIN_SERVICE: Fetcher;
                ACCESS_TOKEN: string;
            };

            const url = new URL(
                "https://garmin-training.arno-pae.workers.dev/daily-health"
            );
            url.searchParams.set("startDate", startDate);
            url.searchParams.set("endDate", endDate);

            const response = await bindings.GARMIN_SERVICE.fetch(
                url.toString(),
                {
                    headers: {
                        Authorization: `Bearer ${bindings.ACCESS_TOKEN}`,
                    },
                    redirect: "manual",
                }
            );

            if (!response.ok) {
                return {
                    isError: true,
                    content: [{
                        type: "text",
                        text: `Garmin request failed: ${response.status}`,
                    }],
                };
            }

            return {
                content: [{
                    type: "text",
                    text: await response.text(),
                }],
            };
        },
    );
}  
	
if (props?.login.toLowerCase() === "ap-code-76") {
    server.registerTool(
        "get_activity_history",
        {
            description: "Retrieve training activities for a date range of up to 366 days. Returns 50 activities per page. Use nextOffset to retrieve subsequent pages until it is null.",
            inputSchema: z.object({
                startDate: z.string().describe("Start date YYYY-MM-DD"),
                endDate: z.string().describe("End date YYYY-MM-DD"),
                offset: z.number().int().min(0).default(0),
                sport: z.string().optional().describe("Optional Garmin activity type, e.g. running or cycling"),
            }),
            annotations: {
                readOnlyHint: true,
                destructiveHint: false,
                openWorldHint: true,
            },
        },
        async ({ startDate, endDate, offset, sport }) => {
            const bindings = env as Env & {
                GARMIN_SERVICE: Fetcher;
                ACCESS_TOKEN: string;
            };

            const url = new URL(
                "https://garmin-training.arno-pae.workers.dev/activity-history"
            );

            url.searchParams.set("startDate", startDate);
            url.searchParams.set("endDate", endDate);
            url.searchParams.set("offset", String(offset));

            if (sport) {
                url.searchParams.set("sport", sport);
            }

            const response = await bindings.GARMIN_SERVICE.fetch(
                url.toString(),
                {
                    headers: {
                        Authorization: `Bearer ${bindings.ACCESS_TOKEN}`,
                    },
                    redirect: "manual",
                }
            );

            return {
                isError: !response.ok,
                content: [{
                    type: "text",
                    text: await response.text(),
                }],
            };
        },
    );
}

if (props?.login.toLowerCase() === "ap-code-76") {
    server.registerTool(
        "get_activity_details",
        {
            description: "Decode an individual Garmin activity into recorded laps and time-series measurements of heart rate, speed, distance, elevation, cadence and power.",
            inputSchema: z.object({
                activityId: z.string().regex(/^[1-9]\d{0,18}$/),
                sampleSeconds: z.number().int().min(10).max(300).default(30),
            }),
            annotations: {
                readOnlyHint: true,
                destructiveHint: false,
                openWorldHint: true,
            },
        },
        async ({ activityId, sampleSeconds }) => {
            try {
                const bindings = env as Env & {
                    GARMIN_SERVICE: Fetcher;
                    ACCESS_TOKEN: string;
                };

                const url = new URL(
                    "https://garmin-training.arno-pae.workers.dev/activity-file"
                );
                url.searchParams.set("activityId", activityId);

                const response = await bindings.GARMIN_SERVICE.fetch(
                    url.toString(),
                    {
                        headers: {
                            Authorization: `Bearer ${bindings.ACCESS_TOKEN}`,
                        },
                        redirect: "manual",
                    }
                );

                if (!response.ok) {
                    throw new Error(`Garmin request failed: ${response.status}`);
                }

                const zip = new Uint8Array(await response.arrayBuffer());

                if (zip.length > 8000000) {
                    throw new Error("Activity archive is too large");
                }

                let selected = false;
                const files = unzipSync(zip, {
                    filter: file => {
                        if (selected ||
                            !file.name.toLowerCase().endsWith(".fit") ||
                            file.originalSize > 16000000) {
                            return false;
                        }
                        selected = true;
                        return true;
                    }
                });

                const fit = Object.values(files)[0];

                if (!fit) {
                    throw new Error("No suitable FIT file found");
                }

                const decoder = new Decoder(
                    Stream.fromArrayBuffer(fit.slice().buffer as ArrayBuffer)
                );

                if (!decoder.isFIT()) {
                    throw new Error("Invalid FIT file");
                }

                const { messages, errors } = decoder.read();

                if (errors.length) {
                    throw new Error("FIT decoding encountered errors");
                }

                const m = messages as any;

                const laps = (m.lapMesgs ?? []).map((l: any, i: number) => ({
                    lap: i + 1,
                    startTime: l.startTime,
                    distanceM: l.totalDistance,
                    durationSec: l.totalTimerTime,
                    avgHR: l.avgHeartRate,
                    maxHR: l.maxHeartRate,
                    avgSpeedMps: l.enhancedAvgSpeed ?? l.avgSpeed,
                    avgCadenceFit: l.avgCadence,
                    avgPower: l.avgPower,
                    ascentM: l.totalAscent,
                    descentM: l.totalDescent,
                    groundContactMs: l.avgStanceTime,
                    stepLengthMm: l.avgStepLength,
                    verticalOscillationMm: l.avgVerticalOscillation,
                }));

                const records = (m.recordMesgs ?? []).filter(
                    (r: any) => r.timestamp &&
                        Number.isFinite(new Date(r.timestamp).getTime())
                );

                const first = records.length
                    ? new Date(records[0].timestamp).getTime()
                    : 0;

                const last = records.length
                    ? new Date(records[records.length - 1].timestamp).getTime()
                    : first;

                const interval = Math.max(
                    sampleSeconds,
                    Math.floor((last - first) / 300000) + 1
                );

                const buckets = new Map<number, any[]>();

                for (const r of records) {
                    const elapsed = (new Date(r.timestamp).getTime() - first) / 1000;
                    const bucket = Math.floor(elapsed / interval);

                    if (!buckets.has(bucket)) buckets.set(bucket, []);
                    buckets.get(bucket)!.push(r);
                }

                const mean = (rows: any[], get: (r: any) => any) => {
                    const values = rows.map(get).filter(Number.isFinite);
                    return values.length
                        ? Math.round(values.reduce((a, b) => a + b, 0) /
                            values.length * 100) / 100
                        : null;
                };

                const samples = [...buckets.entries()].map(([bucket, rows]) => [
                    bucket * interval,
                    rows[rows.length - 1].distance ?? null,
                    mean(rows, r => r.heartRate),
                    mean(rows, r => r.enhancedSpeed ?? r.speed),
                    mean(rows, r => r.enhancedAltitude ?? r.altitude),
                    mean(rows, r => r.cadence),
                    mean(rows, r => r.power),
                ]);

                return {
                    content: [{
                        type: "text",
                        text: JSON.stringify({
                            activityId,
                            lapCount: laps.length,
                            recordCount: records.length,
                            sampleIntervalSec: interval,
                            laps,
                            sampleColumns: [
                                "elapsedSec",
                                "cumulativeDistanceM",
                                "avgHR",
                                "avgSpeedMps",
                                "avgAltitudeM",
                                "avgCadenceFit",
                                "avgPower"
                            ],
                            samples
                        }),
                    }],
                };
            } catch (error) {
                return {
                    isError: true,
                    content: [{
                        type: "text",
                        text: error instanceof Error
                            ? error.message
                            : "Activity decoding failed",
                    }],
                };
            }
        },
    );
}

	return server;
}

const mcpHandler = createMcpHandler(createServer);

const apiHandler = {
    fetch(request: Request, bindings: Env, ctx: ExecutionContext) {
        return mcpHandler(request, bindings, ctx);
    },
} satisfies ExportedHandler<Env>;

export default new OAuthProvider<Env>({
    apiHandler,
    apiRoute: "/mcp",
    authorizeEndpoint: "/authorize",
    clientRegistrationEndpoint: "/register",
    defaultHandler: GitHubHandler as any,
    tokenEndpoint: "/token",
    resourceMetadata: { resource: env.MCP_RESOURCE },
});
