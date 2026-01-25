import Panel from "../components/Panel";

function ExtLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a className="about__link" href={href} target="_blank" rel="noreferrer">
      {children}
      <span className="about__ext" aria-hidden="true">
        ↗
      </span>
    </a>
  );
}

function CodeBlock({
  title,
  subtitle,
  code,
  languageLabel,
}: {
  title?: string;
  subtitle?: string;
  code: string;
  languageLabel?: string;
}) {
  return (
    <div className="about__codeWrap">
      {(title || subtitle) && (
        <div className="about__codeHeader">
          {title && <div className="about__codeTitle">{title}</div>}
          {subtitle && <div className="about__codeSubtitle muted">{subtitle}</div>}
        </div>
      )}

      <div className="about__codeBlock">
        {languageLabel && <div className="about__codeLang">{languageLabel}</div>}
        <pre className="about__code">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
}

export default function AboutPage() {
  const apiCode = `GET /health

POST /analyze
body:
{
  "text": "I tried two new apps and they crashed, so all new apps are unstable."
}

POST /rewrite
body:
{
  "text": "I tried two new apps and they crashed, so all new apps are unstable.",
  "quote": "all new apps are unstable",
  "fallacy_type": "faulty generalization",
  "rationale": "This conclusion generalizes from a very small sample (two apps) to an entire category without sufficient evidence."
}
`;

  return (
    <section className="page about">
      <div className="about__header">
        <h1 className="title">About</h1>
        <p className="muted about__lead">
          Resources for training/dataset, model releases, and the public API used by this frontend.
        </p>
      </div>

      <div className="about__grid">

        <Panel isThinking={false}>
            <h2 className="about__h2">Youtube Demo</h2>
            <p className="about__p muted">Youtube Demo presenting the project</p>
            <p className="about__p">
              <ExtLink href="https://www.youtube.com/watch?v=Egt3-AmN9JY">https://www.youtube.com/watch?v=Egt3-AmN9JY</ExtLink>
            </p>
          </Panel>


        <Panel isThinking={false}>
          <h2 className="about__h2">Training + dataset</h2>
          <p className="about__p muted">Code for training and dataset preparation:</p>
          <p className="about__p">
            <ExtLink href="https://github.com/Dorian-T/LLM-FADES">github.com/Dorian-T/LLM-FADES</ExtLink>
          </p>
        </Panel>

        <Panel isThinking={false}>
          <h2 className="about__h2">Models</h2>

          <div className="about__stack">
            <div className="about__item">
              <div className="about__label">Full model</div>
              <div className="muted about__sub">13Go - LoRA adapter on Mistral 7B Instruct v0.2</div>
              <ExtLink href="https://huggingface.co/maxime-antoine-dev/fades">
                huggingface.co/maxime-antoine-dev/fades
              </ExtLink>
            </div>

            <div className="about__item">
              <div className="about__label">Quantized model</div>
              <div className="muted about__sub">4Go - GGUF (CPU-friendly)</div>
              <ExtLink href="https://huggingface.co/maxime-antoine-dev/fades-mistral-v02-gguf">
                huggingface.co/maxime-antoine-dev/fades-mistral-v02-gguf
              </ExtLink>
            </div>
          </div>
        </Panel>

        <Panel isThinking={false}>
          <h2 className="about__h2">Public API (used by this frontend)</h2>

          <p className="about__p">
            <ExtLink href="https://huggingface.co/spaces/maxime-antoine-dev/fades-api">
              huggingface.co/spaces/maxime-antoine-dev/fades-api
            </ExtLink>
          </p>

          <p className="about__p muted">
            This is the API used by the frontend. It runs on Hugging Face’s free CPU tier with the quantized
            model, so inference might be long on the production website. For the best experience, clone the
            GitHub project locally and run the API on your machine.
          </p>

          <CodeBlock title="API snippet" languageLabel="http" code={apiCode} />
        </Panel>

        <Panel isThinking={false}>
          <h2 className="about__h2">Frontend</h2>
          <p className="about__p muted">Frontend project link:</p>
          <p className="about__p">
            <ExtLink href="https://vercel.com/maximeantoine-9117s-projects/fades-llm-frontend">
              vercel.com/maximeantoine-9117s-projects/fades-llm-frontend
            </ExtLink>
          </p>
        </Panel>
      </div>
    </section>
  );
}
