export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const { ingredients } = req.body;

  if (!ingredients || ingredients.length < 3) {
    return res.status(400).json({ error: '食材を3つ入力してください' });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'APIキーが設定されていません' });
  }

  const prompt = `あなたは狂気のカオス料理研究家です。以下の食材を使って、完全にイカれた闇鍋レシピを考案してください。

食材: ${ingredients.join('、')}

以下のJSON形式で回答してください（余計な文字列は一切含めないこと）:
{
  "recipeName": "完全に狂ったレシピ名（例：「宇宙の涙で煮込む〇〇の悪夢」など、創造的でカオスな名前）",
  "steps": [
    "手順1（ユーモアと狂気を交えて）",
    "手順2",
    "手順3",
    "手順4",
    "手順5"
  ],
  "surpriseScore": 85,
  "comment": "このレシピへの一言コメント（狂気のシェフとして）"
}

surpriseScoreは1〜100の整数で、食材の組み合わせの意外性を表します。必ずJSONのみ返してください。`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1024,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      return res.status(response.status).json({ error: errorData.error?.message || 'Claude APIエラー' });
    }

    const data = await response.json();
    const content = data.content[0].text;

    let recipe;
    try {
      recipe = JSON.parse(content);
    } catch {
      // Try to extract JSON from the response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        recipe = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('JSONパースエラー');
      }
    }

    return res.status(200).json(recipe);
  } catch (error) {
    return res.status(500).json({ error: error.message || 'サーバーエラーが発生しました' });
  }
}
