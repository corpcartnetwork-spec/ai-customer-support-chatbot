export default async function handler(req, res) {
  const allowedOrigin = [
    "https://ai-customer-support-chatbot-weld.vercel.app",
    "https://corpcart.wixstudio.com"
    ];

  const origin = req.headers.origin;

  if (origin && !allowedOrigin.includes(origin)) {
    return res.status(403).json({
      error: "Origin not allowed"
    });
  }

  res.setHeader(
    "Access-Control-Allow-Origin",
    origin || allowedOrigin[0]
  );
  res.setHeader(
    "Access-Control-Allow-Methods",
    "POST, OPTIONS"
  );
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type"
  );

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    const message = req.body?.message;

    const history= Array.isArray(req.body?.history)
    ? req.body.history.slice(-20)
      :[{ role: "User", content:message.trim() }];

    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.length > 2000
    ) {
      return res.status(400).json({
        error: "Invalid message"
      });
    }

    const response = await fetch(
      "https://api.openai.com/v1/responses",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization":
            `Bearer ${process.env.OPENAI_API_KEY}`
        },
        body: JSON.stringify({
          model: "gpt-6.3-astra",
          instructions:
            "You are a helpful and professional customer support assistant. Give clear, friendly and concise answers. Do not invent company information.",
          input: history
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("OpenAI API error:", data);
      return res.status(502).json({
        error: "AI service temporarily unavailable"
      });
    }

    const reply = (data.output || [])
    .flatMap(item => item.content || [])
    .filter(item => item.type === "output_text")
    .map(item => item.text)
    .join("\n");

return res.status(200).json({
    reply: reply || "AI response was empty."
});

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "Something went wrong."
    });
  }
}
