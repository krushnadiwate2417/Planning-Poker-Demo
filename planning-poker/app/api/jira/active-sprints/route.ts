export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const boardId = searchParams.get("boardId");

  const email = process.env.JIRA_EMAIL!;
  const token = process.env.JIRA_API_TOKEN!;
  const auth = Buffer.from(`${email}:${token}`).toString("base64");

  const res = await fetch(
    `https://provusinc.atlassian.net/rest/agile/1.0/board/${boardId}/sprint?state=active`,
    {
      headers: {
        Authorization: `Basic ${auth}`,
        Accept: "application/json",
      },
    }
  );
  const data = await res.json();

  return Response.json(data);
}