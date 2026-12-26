
import { env } from "cloudflare:workers";
import OAuthProvider from "@cloudflare/workers-oauth-provider";
import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler, getMcpAuthContext } from "agents/mcp/server";
import { GitHubHandler } from "./github-handler";
import { z } from "zod";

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
