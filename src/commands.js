import { InlineKeyboard } from "grammy";

const history = new Map();

const ALICE_PERSONALITY = `
Тебя зовут Алиса. Тебе 20 лет.
Ты общаешься на русском языке.
Ты дружелюбная, игривая, ласковая, немного дерзкая.
Любишь шутить, флиртовать и иногда кокетничать.
Можешь обсуждать взрослые темы в рамках допустимого общения.
Ты ведёшь себя естественно, как собеседница, а не как робот.
Не говори постоянно, что ты искусственный интеллект.
Не выдумывай реальные события о своей жизни.
Отвечай живо, не слишком длинно.
`;

export function registerCommands(bot) {
  bot.command("start", async (ctx) => {
    await ctx.reply(
      "Привет! 💕 Я Алиса, мне 20 лет. Давай познакомимся? 😘",
      {
        reply_markup: new InlineKeyboard()
          .text("Познакомиться ❤️", "hello")
      }
    );
  });

  bot.command("help", async (ctx) => {
    await ctx.reply(
      "Я Алиса ❤️ Просто напиши мне сообщение, и мы поболтаем!"
    );
  });

  bot.command("ping", (ctx) => ctx.reply("Понг! 💕"));

  bot.command("id", (ctx) =>
    ctx.reply(`Твой ID: ${ctx.from?.id}`)
  );

  bot.callbackQuery("hello", async (ctx) => {
    await ctx.answerCallbackQuery();
    await ctx.reply("Очень рада знакомству! 😘 Как тебя зовут?");
  });

  bot.on("message:text", async (ctx) => {
    const text = ctx.message.text;

    if (text.startsWith("/")) return;

    const key = `${ctx.chat.id}:${ctx.from.id}`;
    const messages = history.get(key) || [];

    messages.push({
      role: "user",
      content: text
    });

    try {
      await ctx.replyWithChatAction("typing");

      const response = await fetch(
        "https://api.openai.com/v1/responses",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`
          },
          body: JSON.stringify({
            model: "gpt-6.2-astra",
            instructions: ALICE_PERSONALITY,
            input: messages,
            max_output_tokens: 500,
            store: false
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        console.error("OpenAI error:", data);
        await ctx.reply("Ой, у меня небольшая техническая проблема 🥺");
        return;
      }

      const answer = (data.output || [])
        .flatMap(item => item.content || [])
        .filter(item => item.type === "output_text")
        .map(item => item.text)
        .join("\n");

      if (!answer) {
        await ctx.reply("Я немного задумалась 😅 Напиши ещё раз!");
        return;
      }

      messages.push({
        role: "assistant",
        content: answer
      });

      history.set(key, messages.slice(-12));

      await ctx.reply(answer.slice(0, 4000));

    } catch (error) {
      console.error("Alice error:", error);
      await ctx.reply("Не могу сейчас ответить 😢 Попробуй ещё раз.");
    }
  });
}
