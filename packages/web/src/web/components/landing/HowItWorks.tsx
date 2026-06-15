import { motion } from "framer-motion";
import { Upload, Cpu, Headphones } from "lucide-react";

const steps = [
  {
    icon: Upload,
    num: "01",
    title: "Upload PDF",
    desc: "Drop any research paper, whitepaper, or academic document. Up to 25MB.",
  },
  {
    icon: Cpu,
    num: "02",
    title: "AI Processes",
    desc: "We extract, chunk, and synthesize a full script tailored to your chosen audience mode.",
  },
  {
    icon: Headphones,
    num: "03",
    title: "Listen & Explore",
    desc: "Get a podcast with transcript, key insights, timeline, and an AI chat interface.",
  },
];

export default function HowItWorks() {
  return (
    <section className="py-24 px-6 border-t border-zinc-800/60">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-16">
          <p className="text-indigo-400 text-sm uppercase tracking-widest mb-3">How it works</p>
          <h2 className="text-3xl md:text-4xl font-bold text-white">
            Three steps to your podcast
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {steps.map((step, i) => (
            <motion.div
              key={step.num}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="flex flex-col items-center text-center gap-4"
            >
              <div className="relative">
                <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                  <step.icon className="w-6 h-6 text-indigo-400" />
                </div>
                <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-zinc-900 border border-zinc-700 flex items-center justify-center">
                  <span className="text-[10px] font-bold text-zinc-400">{step.num}</span>
                </div>
                {i < steps.length - 1 && (
                  <div className="hidden md:block absolute left-full top-1/2 -translate-y-1/2 w-8 border-t border-dashed border-zinc-700 ml-4" />
                )}
              </div>
              <div>
                <h3 className="text-zinc-100 font-semibold mb-1.5">{step.title}</h3>
                <p className="text-zinc-500 text-sm leading-relaxed">{step.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
