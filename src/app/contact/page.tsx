import ContactForm from "../ContactForm";

export default function ContactPage() {
  return (
    <main className="mx-auto grid min-h-[calc(100vh_-_82px)] w-[min(1000px,_calc(100%_-_64px))] grid-cols-[0.8fr_1.2fr] items-start gap-16 py-20 max-md:gap-10 max-sm:min-h-0 max-sm:w-[calc(100%_-_40px)] max-sm:grid-cols-1 max-sm:gap-8 max-sm:py-12">
      <section>
        <p className="mb-3 flex items-center gap-[9px] text-[10px] font-bold tracking-[1.5px] text-muted uppercase">
          <span className="size-[7px] rounded-full bg-orange" />
          Get in touch
        </p>
        <h1 className="mb-4 font-serif text-[clamp(42px,6vw,64px)] leading-none font-normal tracking-[-2px]">
          Contact us.
        </h1>
        <p className="max-w-sm text-sm leading-7 text-muted">
          Have a question, story idea, or just want to say hello? Send us a
          message and we&apos;ll get back to you.
        </p>
      </section>

      <section className="w-full border border-line bg-white p-7 shadow-[0_16px_50px_rgb(32_52_45/8%)] sm:p-10">
        <ContactForm />
      </section>
    </main>
  );
}
