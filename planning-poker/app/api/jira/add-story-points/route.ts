//PUT FUNCTION TO ADD STORY POINTS TO JIRA ISSUE
export async function PUT(req: Request) {
  const { issueId, storyPoints } = await req.json();
    const email = process.env.JIRA_EMAIL!;
    const token = process.env.JIRA_API_TOKEN!;
    const auth = Buffer.from(`${email}:${token}`).toString("base64");
    const res = await fetch(
        `https://provusinc.atlassian.net/rest/api/3/issue/${issueId}`,
        {
            method: "PUT",
            headers: {
                "Authorization": `Basic ${auth}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                fields: {
                    "customfield_10029": storyPoints
                }
            })
        }
    );
    const data = await res.json();
    console.log(data);    
    // console.log(data.fields["customfield_10029"]);    
    return Response.json(data);
}   