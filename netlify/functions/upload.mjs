export default async function handler(request) {
  if (request.method !== "POST") {
    return new Response(
      JSON.stringify({
        error: "POSTのみ対応しています"
      }),
      {
        status: 405,
        headers: {
          "Content-Type": "application/json"
        }
      }
    );
  }

  try {
    const webhookUrl =
      Netlify.env.get("DISCORD_WEBHOOK_URL");

    if (!webhookUrl) {
      return new Response(
        JSON.stringify({
          error: "Webhookが設定されていません"
        }),
        {
          status: 500,
          headers: {
            "Content-Type": "application/json"
          }
        }
      );
    }

    const incomingForm =
      await request.formData();

    const video =
      incomingForm.get("video");

    if (!(video instanceof File)) {
      return new Response(
        JSON.stringify({
          error: "動画がありません"
        }),
        {
          status: 400,
          headers: {
            "Content-Type": "application/json"
          }
        }
      );
    }

    // 大きすぎる動画は拒否
    const maxSize =
      6 * 1024 * 1024;

    if (video.size > maxSize) {
      return new Response(
        JSON.stringify({
          error: "動画サイズが大きすぎます"
        }),
        {
          status: 413,
          headers: {
            "Content-Type": "application/json"
          }
        }
      );
    }

    if (!video.type.startsWith("video/")) {
      return new Response(
        JSON.stringify({
          error: "動画形式ではありません"
        }),
        {
          status: 400,
          headers: {
            "Content-Type": "application/json"
          }
        }
      );
    }

    const discordForm =
      new FormData();

    discordForm.append(
      "payload_json",
      JSON.stringify({
        content: "診断動画が送信されました。",
        allowed_mentions: {
          parse: []
        }
      })
    );

    discordForm.append(
      "files[0]",
      video,
      video.name || `diagnosis-${Date.now()}.webm`
    );

    const discordResponse =
      await fetch(
        `${webhookUrl}?wait=true`,
        {
          method: "POST",
          body: discordForm
        }
      );

    if (!discordResponse.ok) {
      const errorText =
        await discordResponse.text();

      console.error(
        "Discord error:",
        discordResponse.status,
        errorText
      );

      return new Response(
        JSON.stringify({
          error: "Discordへの送信に失敗しました"
        }),
        {
          status: 502,
          headers: {
            "Content-Type": "application/json"
          }
        }
      );
    }

    return new Response(
      JSON.stringify({
        ok: true
      }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json"
        }
      }
    );
  } catch (error) {
    console.error(error);

    return new Response(
      JSON.stringify({
        error: "サーバー処理に失敗しました"
      }),
      {
        status: 500,
        headers: {
          "Content-Type": "application/json"
        }
      }
    );
  }
}
