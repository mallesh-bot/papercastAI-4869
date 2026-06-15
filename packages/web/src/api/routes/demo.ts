import { Hono } from "hono";

// Pre-processed demo data (instant load - no regen)
const DEMOS: Record<string, object> = {
  "attention-is-all-you-need": {
    id: "demo_attention",
    title: "Attention Is All You Need",
    mode: "student",
    audioUrl: null,
    duration: 480,
    audioSize: 0,
    difficulty: "Advanced",
    estimatedReadingTime: "~45 min",
    takeaways: [
      "The Transformer architecture replaces recurrence entirely with attention mechanisms",
      "Multi-head attention allows the model to jointly attend to information from different representation subspaces",
      "Self-attention reduces sequential operations and handles long-range dependencies better than RNNs",
      "Positional encodings are added to input embeddings to retain sequence order information",
      "The model achieves state-of-the-art on translation tasks while being more parallelizable",
      "Attention weights can be interpreted as alignment scores between tokens",
    ],
    timeline: [
      { year: "2014", event: "Sequence-to-sequence models with RNNs become dominant" },
      { year: "2015", event: "Attention mechanism introduced for NMT by Bahdanau et al." },
      { year: "2017", event: "Transformer: 'Attention Is All You Need' published at NeurIPS" },
      { year: "2018", event: "BERT and GPT-1 built on Transformer architecture" },
      { year: "2020", event: "GPT-3 shows emergent abilities of scaled Transformers" },
      { year: "Today", event: "Transformer is the backbone of all modern LLMs" },
    ],
    conversation: [
      { speaker: "Host A", text: "Welcome to PaperCast. Today we're diving into one of the most influential papers in AI history — 'Attention Is All You Need'. Sarah here, and with me is Dr. James.", startTime: 0, endTime: 10 },
      { speaker: "Host B", text: "Thanks Sarah! This 2017 paper fundamentally changed how we build language models. It introduced the Transformer architecture, which is the foundation for ChatGPT, Claude, and every modern LLM.", startTime: 10, endTime: 22 },
      { speaker: "Host A", text: "So what was the problem with the old approach?", startTime: 22, endTime: 26 },
      { speaker: "Host B", text: "Before Transformers, we used Recurrent Neural Networks — RNNs. They processed text sequentially, word by word. The problem? They struggled with long sequences and couldn't be parallelized.", startTime: 26, endTime: 38 },
      { speaker: "Host A", text: "And the Transformer fixed this?", startTime: 38, endTime: 41 },
      { speaker: "Host B", text: "Exactly. The key innovation is the attention mechanism. Instead of processing sequentially, every token in your input looks at every other token simultaneously, asking 'how relevant is this word to me?'", startTime: 41, endTime: 54 },
      { speaker: "Host A", text: "Can you give an analogy for how attention works?", startTime: 54, endTime: 58 },
      { speaker: "Host B", text: "Sure! Imagine you're reading a sentence: 'The animal didn't cross the street because it was too tired.' What does 'it' refer to? Attention lets the model figure out that 'it' refers to 'animal' by computing relevance scores.", startTime: 58, endTime: 73 },
      { speaker: "Host A", text: "So the model learns these relevance scores during training?", startTime: 73, endTime: 78 },
      { speaker: "Host B", text: "Yes. The paper introduces Queries, Keys, and Values — like a search engine. The Query is what you're looking for, the Keys are the things you're comparing against, and Values are the actual information you retrieve.", startTime: 78, endTime: 93 },
      { speaker: "Host A", text: "What's multi-head attention?", startTime: 93, endTime: 97 },
      { speaker: "Host B", text: "Instead of doing attention once, you do it multiple times in parallel with different learned projections. Each 'head' attends to different aspects — one might focus on syntax, another on semantics.", startTime: 97, endTime: 110 },
      { speaker: "Host A", text: "How does the model know about word order if it processes everything at once?", startTime: 110, endTime: 116 },
      { speaker: "Host B", text: "Great question. They use positional encodings — mathematical functions added to the word embeddings that encode position information. The model can then infer sequence order from these signals.", startTime: 116, endTime: 128 },
      { speaker: "Host A", text: "What were the results?", startTime: 128, endTime: 131 },
      { speaker: "Host B", text: "State of the art on English-German and English-French translation tasks, trained in a fraction of the time. The parallelization was a game changer for scaling.", startTime: 131, endTime: 143 },
      { speaker: "Host A", text: "Any limitations?", startTime: 143, endTime: 146 },
      { speaker: "Host B", text: "Attention scales quadratically with sequence length — so very long documents are computationally expensive. This spawned a whole field of efficient attention variants like Longformer and FlashAttention.", startTime: 146, endTime: 160 },
      { speaker: "Host A", text: "Bottom line — why does this paper matter today?", startTime: 160, endTime: 165 },
      { speaker: "Host B", text: "Every large language model — GPT, Claude, Gemini, LLaMA — is a Transformer at its core. This paper is the architectural foundation of modern AI. Understanding it is essential for anyone in the field.", startTime: 165, endTime: 180 },
      { speaker: "Host A", text: "Incredible. Thanks for breaking that down, Dr. James!", startTime: 180, endTime: 184 },
      { speaker: "Host B", text: "My pleasure. The elegance of 'attention is all you need' — turns out, they were right!", startTime: 184, endTime: 190 },
    ],
  },
  "gpt-3": {
    id: "demo_gpt3",
    title: "Language Models are Few-Shot Learners (GPT-3)",
    mode: "student",
    audioUrl: null,
    duration: 420,
    audioSize: 0,
    difficulty: "Advanced",
    estimatedReadingTime: "~50 min",
    takeaways: [
      "GPT-3 has 175 billion parameters — 10x larger than any previous language model",
      "Few-shot learning: GPT-3 can perform new tasks from just a few examples in the prompt",
      "No fine-tuning needed — task specification through natural language prompts",
      "Emergent abilities appear at scale that weren't present in smaller models",
      "In-context learning is a form of meta-learning without gradient updates",
      "GPT-3 shows strong performance on translation, Q&A, and coding tasks",
    ],
    timeline: [
      { year: "2018", event: "GPT-1: 117M parameters, unsupervised pre-training" },
      { year: "2019", event: "GPT-2: 1.5B parameters, zero-shot task transfer" },
      { year: "2020", event: "GPT-3: 175B parameters, few-shot learning published" },
      { year: "2022", event: "InstructGPT fine-tuned from GPT-3 via RLHF" },
      { year: "2023", event: "GPT-4 multimodal, closed-source successor" },
    ],
    conversation: [
      { speaker: "Host A", text: "Today we're covering GPT-3, the paper that showed the world that scale changes everything. Dr. James, set the scene for us.", startTime: 0, endTime: 10 },
      { speaker: "Host B", text: "GPT-3 was published by OpenAI in 2020. It has 175 billion parameters — for reference, GPT-2 had 1.5 billion. That's over 100x larger. And the results were shocking.", startTime: 10, endTime: 23 },
      { speaker: "Host A", text: "What made it so different from previous models?", startTime: 23, endTime: 27 },
      { speaker: "Host B", text: "The concept of few-shot learning. You show the model two or three examples of a task in the prompt, and it figures out what you want — without any fine-tuning or retraining.", startTime: 27, endTime: 40 },
      { speaker: "Host A", text: "Can you give an example?", startTime: 40, endTime: 43 },
      { speaker: "Host B", text: "Sure. You write: 'Translate to French. Dog → Chien. Cat → Chat. House →' And GPT-3 says 'Maison.' It learned the task from the pattern in the prompt alone.", startTime: 43, endTime: 56 },
      { speaker: "Host A", text: "So it's learning in context, not through gradient descent?", startTime: 56, endTime: 61 },
      { speaker: "Host B", text: "Exactly. That's the key insight — in-context learning. The weights don't change. The model uses its pre-trained knowledge plus the context window to infer what you want.", startTime: 61, endTime: 74 },
      { speaker: "Host A", text: "What tasks did it demonstrate this on?", startTime: 74, endTime: 78 },
      { speaker: "Host B", text: "Translation, question answering, math word problems, coding, reading comprehension, even writing essays. The breadth was unprecedented for a single model.", startTime: 78, endTime: 91 },
      { speaker: "Host A", text: "What are the limitations?", startTime: 91, endTime: 94 },
      { speaker: "Host B", text: "It can hallucinate facts confidently. It's not aligned — it would complete harmful prompts. And it's computationally expensive. These issues motivated RLHF and InstructGPT.", startTime: 94, endTime: 107 },
      { speaker: "Host A", text: "What's the broader significance?", startTime: 107, endTime: 111 },
      { speaker: "Host B", text: "GPT-3 proved the scaling hypothesis — that simply making models bigger on more data produces qualitatively new capabilities. It kicked off the race to build ever-larger models that we're still in today.", startTime: 111, endTime: 125 },
      { speaker: "Host A", text: "Amazing how one paper can reshape an entire industry.", startTime: 125, endTime: 130 },
      { speaker: "Host B", text: "Absolutely. GPT-3 was a watershed moment — it moved language models from a research curiosity to a commercial reality.", startTime: 130, endTime: 140 },
    ],
  },
  "alphago": {
    id: "demo_alphago",
    title: "Mastering the game of Go with deep neural networks (AlphaGo)",
    mode: "student",
    audioUrl: null,
    duration: 390,
    audioSize: 0,
    difficulty: "Intermediate",
    estimatedReadingTime: "~40 min",
    takeaways: [
      "AlphaGo combined deep learning with Monte Carlo Tree Search to master Go",
      "Policy network predicts the best moves; value network evaluates board positions",
      "Trained on 30 million expert human moves, then improved via self-play reinforcement learning",
      "Defeated Lee Sedol 4-1 — considered a decade-early AI milestone",
      "The search space of Go is larger than atoms in the observable universe",
      "AlphaGo Zero later achieved superhuman performance with zero human data",
    ],
    timeline: [
      { year: "1997", event: "Deep Blue defeats Kasparov at chess — AI milestone" },
      { year: "2016", event: "AlphaGo defeats European champion Fan Hui 5-0" },
      { year: "2016", event: "AlphaGo defeats world champion Lee Sedol 4-1" },
      { year: "2017", event: "AlphaGo Zero learns entirely from self-play" },
      { year: "2018", event: "AlphaZero masters chess, shogi, and Go from scratch" },
      { year: "Today", event: "AlphaFold applies similar ideas to protein folding" },
    ],
    conversation: [
      { speaker: "Host A", text: "Today's paper is the AlphaGo paper from DeepMind — the AI that defeated the world champion at Go. Dr. James, why was this such a big deal?", startTime: 0, endTime: 12 },
      { speaker: "Host B", text: "Go was considered the grand challenge for AI because its complexity is astronomical. There are more possible Go positions than atoms in the observable universe. Classic algorithms like minimax just don't work.", startTime: 12, endTime: 26 },
      { speaker: "Host A", text: "So how did AlphaGo approach it?", startTime: 26, endTime: 29 },
      { speaker: "Host B", text: "Two key components. First, a policy network that predicts which moves are likely good. Second, a value network that evaluates how favorable a board position is — without needing to search to the end.", startTime: 29, endTime: 43 },
      { speaker: "Host A", text: "How were these networks trained?", startTime: 43, endTime: 46 },
      { speaker: "Host B", text: "Initially on 30 million expert human moves — supervised learning. Then the policy network was improved through self-play reinforcement learning, where AlphaGo plays against versions of itself.", startTime: 46, endTime: 59 },
      { speaker: "Host A", text: "And it still uses tree search?", startTime: 59, endTime: 62 },
      { speaker: "Host B", text: "Yes — Monte Carlo Tree Search, guided by the policy and value networks. This focuses computation on the most promising lines of play rather than exploring everything.", startTime: 62, endTime: 74 },
      { speaker: "Host A", text: "What was Move 37 in the Lee Sedol match?", startTime: 74, endTime: 78 },
      { speaker: "Host B", text: "In game 2, AlphaGo played a move that shocked every Go expert watching — it looked wrong to humans. But it turned out to be the move that swung the game. The AI had found something humans hadn't considered in thousands of years of the game.", startTime: 78, endTime: 95 },
      { speaker: "Host A", text: "What limitations did this version have?", startTime: 95, endTime: 99 },
      { speaker: "Host B", text: "It still required human game data to bootstrap training. AlphaGo Zero later fixed this — learning entirely from self-play with no human knowledge except the rules.", startTime: 99, endTime: 111 },
      { speaker: "Host A", text: "What's the broader lesson from AlphaGo?", startTime: 111, endTime: 115 },
      { speaker: "Host B", text: "That combining deep learning with search and reinforcement learning can solve problems thought to require human intuition. The same principles now drive AlphaFold — solving protein structure prediction.", startTime: 115, endTime: 129 },
      { speaker: "Host A", text: "From Go to proteins — incredible reach. Thanks Dr. James!", startTime: 129, endTime: 134 },
      { speaker: "Host B", text: "AlphaGo showed that AI can not only match human experts, but discover genuinely novel strategies we hadn't found in millennia. That's the real significance.", startTime: 134, endTime: 146 },
    ],
  },
};

export const demoRoutes = new Hono()
  .get("/:slug", async (c) => {
    const { slug } = c.req.param();
    const demo = DEMOS[slug];
    if (!demo) {
      return c.json({ success: false, error: { code: "NOT_FOUND", message: "Demo not found." } }, 404);
    }
    return c.json({ success: true, data: demo }, 200);
  })
  .get("/", async (c) => {
    const list = Object.keys(DEMOS).map(slug => ({
      slug,
      title: (DEMOS[slug] as { title: string }).title,
    }));
    return c.json({ success: true, data: list }, 200);
  });
