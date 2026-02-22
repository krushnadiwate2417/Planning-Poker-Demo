export async function GET() {
  const email = process.env.JIRA_EMAIL!;
  const token = process.env.JIRA_API_TOKEN!;

  const auth = Buffer.from(`${email}:${token}`).toString("base64");

  const response = await fetch(
    "https://provusinc.atlassian.net/rest/agile/1.0/board",
    {
      headers: {
        Authorization: `Basic ${auth}`,
        Accept: "application/json",
      },
    }
  );

  const data = await response.json();
  console.log(data);

  return Response.json(data);
}