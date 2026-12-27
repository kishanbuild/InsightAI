import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export const FAQS = [
  {
    question: "Can an answer cite the wrong PDF?",
    answer: "Retrieval is scoped to the namespace of the document you opened. Chunks carry their page number through embedding and retrieval, and the model is instructed to cite only those supplied passages. Click any [p. N] reference to check the page yourself.",
  },
  {
    question: "What actually happens to a 200-page contract?",
    answer: "On Pro, every page is parsed and split into overlapping 1,200-character windows. Each window receives a text-embedding-ada-002 vector and is stored in that file’s Pinecone namespace. Free documents stop at the five-page plan limit with a clear indexing error.",
  },
  {
    question: "Why block private IP addresses during ingestion?",
    answer: "A remote PDF URL is still a server-side network request. Without validation, it could be used to reach cloud metadata or services on your private network. InsightAI accepts HTTPS only, allowlists document hosts, rejects private and reserved ranges, and validates every redirect again.",
  },
  {
    question: "Do I need API keys to try the workspace?",
    answer: "No. Local demo mode stores uploads on disk and uses deterministic lexical retrieval, so uploading and asking questions still works. Add OpenAI and Pinecone keys for neural embeddings and gpt-4o-mini answers; add Clerk, UploadThing, and Stripe for their production integrations.",
  },
  {
    question: "Where is my conversation stored?",
    answer: "Messages live in PostgreSQL beside the file and user records. The reader loads older turns with cursor pagination, sends the latest six turns as context, and saves the final assistant response after streaming finishes.",
  },
  {
    question: "What changes when I upgrade?",
    answer: "Your library grows from 10 to 50 PDFs, the upload ceiling moves from 4 MB to 16 MB, and the five-page document limit is removed. The citation model and streaming pipeline are identical on both plans.",
  },
];

export function FAQ() {
  return (
    <section id="faq" className="scroll-mt-24 border-t border-border py-24 md:py-32">
      <div className="container-page grid gap-12 lg:grid-cols-[0.75fr_1.25fr]">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">Worth asking</p>
          <h2 className="text-balance mt-4 text-[clamp(2.25rem,4vw,3.5rem)] font-medium leading-[1.04] tracking-[-0.045em]">Before you trust<br /><span className="font-display italic">the first answer.</span></h2>
          <p className="mt-5 max-w-sm text-sm leading-[1.75] text-muted-foreground">The implementation details behind citations, isolation, limits, and local demo mode.</p>
        </div>
        <Accordion type="single" collapsible className="w-full border-t border-border">
          {FAQS.map((faq, index) => (
            <AccordionItem key={faq.question} value={`faq-${index}`}>
              <AccordionTrigger>{faq.question}</AccordionTrigger>
              <AccordionContent>{faq.answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
