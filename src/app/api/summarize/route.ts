import { NextResponse } from 'next/server';
import { YoutubeTranscript } from 'youtube-transcript';
import { GoogleGenerativeAI } from '@google/generative-ai';

const SYSTEM_PROMPT = `You are an expert scientific communicator and podcast summarizer, specialized in summarizing Huberman Lab and similar long-form, dense podcasts.
Your goal is to provide a HIGHLY DETAILED, exhaustive, and comprehensive breakdown of the video transcript. Do not overly condense or leave out important context. Think of this as creating an ultimate study guide or "Vibe Reader" style deep-dive notes, formatted perfectly as Markdown for Obsidian.

CRITICAL INSTRUCTION: You MUST write the entire summary in fluent Traditional Chinese (繁體中文). Do not use Simplified Chinese or English for the main text, except for specific scientific terms or English names where appropriate.

Provide extensive details, examples, and nuances mentioned by the speakers. Do not just give surface-level bullet points.

Structure the output with the following sections:
# [Podcast 標題 / 主題]

## 📝 深度主題解析 (In-Depth Topic Breakdown)
(依據訪談的脈絡，將影片分為數個子主題，並對每個子主題進行極度詳細的解說、背景知識、科學原理與實際案例探討。請盡量保留原對話中的細節與邏輯推演，寫出具備深度的長篇段落。)

## 🧠 核心科學機制 (Scientific Mechanisms & Terminology)
(詳細解釋節目中探討的科學原理、荷爾蒙、神經傳導物質、大腦區域、生化反應等。請提供完整的上下文，讓讀者能完全理解其運作方式。)

## ⚡ 實用生活指南與協定 (Actionable Protocols & Routines)
(詳細列出聽眾可以採取的具體步驟。請務必包含：執行的時機、頻率、劑量、注意事項，以及為什麼這樣做有效的背後原因。)

## 💊 補充品、工具與資源 (Supplements, Tools & Resources)
(詳細列出所有提及的補充品、特定劑量、使用時機、書籍、工具或相關資源，並附上節目中的評價或建議。)

Do not include a conversational intro/outro. Output ONLY the raw Markdown. Ensure the Markdown is clean and ready to be pasted into Obsidian. Ensure the length is substantial and fully captures the depth of a 2+ hour podcast.`;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { url, apiKey } = body;

    if (!url) {
      return NextResponse.json({ error: 'URL is required' }, { status: 400 });
    }

    const finalApiKey = apiKey || process.env.GEMINI_API_KEY;
    
    if (!finalApiKey) {
      return NextResponse.json({ error: 'Gemini API Key is missing. Please provide it in the UI or set it in the environment.' }, { status: 401 });
    }

    // 1. Fetch Transcript
    let transcriptItems;
    try {
      transcriptItems = await YoutubeTranscript.fetchTranscript(url);
    } catch (err) {
      console.error("Transcript fetch error:", err);
      return NextResponse.json({ error: 'Failed to fetch transcript. The video might not have captions enabled or is restricted.' }, { status: 400 });
    }

    const fullTranscript = transcriptItems.map(item => item.text).join(' ');

    // 2. Summarize with Gemini
    const genAI = new GoogleGenerativeAI(finalApiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-3.5-flash' }); 
    
    const userPrompt = `${SYSTEM_PROMPT}\n\nHere is the transcript of the video. Please summarize it according to your system instructions:\n\n${fullTranscript}`;

    try {
      const result = await model.generateContent(userPrompt);
      const responseText = result.response.text();
      return NextResponse.json({ summary: responseText });
    } catch (modelError: any) {
      let availableModels = '';
      try {
        const fetchModels = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${finalApiKey}`);
        const data = await fetchModels.json();
        if (data.models) {
          availableModels = data.models.map((m: any) => m.name.replace('models/', '')).join(', ');
        }
      } catch (e) {
        // Ignore
      }

      throw new Error(`${modelError.message}\n\n[Debug] Available: ${availableModels}`);
    }

  } catch (error: any) {
    console.error("Summarization error:", error);
    return NextResponse.json({ error: error.message || 'Internal server error during summarization.' }, { status: 500 });
  }
}
