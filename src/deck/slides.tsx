import { type ComponentType, useEffect, useMemo, useState } from "react";
import { AgentLabel, Calendar, ClaudeDays, Clock, CostCurve, MISSING, NeuronDrawing, NeuronPlot, PromptBars, PullRequests, Tally, TokenField, Week } from "../shared/charts";
import { fmt, journey, line } from "../shared/data";
import { Sketch } from "../shared/icons";
import { Handwriting, Line } from "../shared/ink";
import { train } from "../shared/neuron";
import { Merges } from "../shared/oss";
import { Google, JANUARY, marketing, Routines, routines } from "../shared/work";
import { At, Figure, Margin, Mark, Shot, Source, Title, useEased, useProgress, useStage } from "./kit";

type Slide = { id: string; name: string; tone: "paper" | "carbon"; lit: number[]; marked?: number[]; className?: string; bare?: boolean; Body: ComponentType };

const ALL = line.words.map((_, i) => i);
const PROMISE = [0, 1, 2, 3, 4];
const PROBLEMS = [5, 6, 7, 8];
const CODE = [9, 10];
const APPS = [11, 12, 13, 14];
const AI = [15, 16, 17];
const g = journey.github;
const prompts = journey.prompts;
const said = prompts.said;
const tokens = journey.tokens;
const year = g.prYear as Record<string, { opened: number; merged: number }>;
const active = g.activeDays as Record<string, number>;
const commits = g.commits as Record<string, number>;
const byHand = Math.max(...Object.entries(year).filter(([y]) => Number(y) < 2025).map(([, v]) => v.opened));
const thisYear = year[2026].opened;
const oneIn = Math.round(tokens.empryo / tokens.empryoOutput);
const reread = Math.round((oneIn * tokens.empryoCacheRead) / tokens.empryo);
const claudeOnce = tokens.claudeCounter / 2;
const lostShare = tokens.claudeDays.lost.reduce((a, n) => a + n, 0) / prompts.perTool["Claude Code"];
const billions = (n: number) => (n / 1e9).toFixed(1);

function Cover() {
  const p = useProgress(4600, 300);
  return (
    <>
      <Margin when="Around 2017" />
      <At x={5} y={2.25} w={25.5} className="hand">
        <Handwriting progress={p} color="#232c86" />
      </At>
      <At x={5} y={11.5} w={25} up className="cover-title">
        <h1>I wrote that line in a notebook. These are the nine years after it.</h1>
      </At>
      <At x={5} y={12.5} w={20}>
        <p className="lead">Ismail Ghallou, most people call me Smakosh. Most numbers here come from my own logs, my repositories and GitHub. The last slide names the rest.</p>
      </At>
    </>
  );
}

function Pens() {
  return (
    <>
      <Margin when="2016 or 2017">I never dated the page.</Margin>
      <Title>This is the page. I still have it.</Title>
      <At x={5} y={4.75} w={26}>
        <img className="photo" src={`${import.meta.env.BASE_URL}shots/notebook.webp`} alt="The notebook page: My skills will be about solving real life problems with js/python by making web/mobile apps empowered with Ai." />
      </At>
      <At x={5} y={13} w={26} className="pens">
        <p>
          <i style={{ background: "var(--ink)" }} />
          Blue is me, by hand
        </p>
        <p>
          <i style={{ background: "var(--hl)" }} />
          Yellow is with AI
        </p>
        <p>
          <i style={{ background: "var(--red)" }} />
          Red is what went wrong
        </p>
      </At>
    </>
  );
}

const STARS: [string, string, string, boolean?][] = [
  ["26 Feb 2017", "Phillip", "a bot that learned a fighting game"],
  ["12 Mar 2017", "Flappy Bird Genetic Algorithms", "a game played by evolution"],
  ["28 Jan 2018", "Screenshot-to-code", "a mock-up goes in, a web page comes out", true],
  ["10 Feb 2018", "pix2code", "the same idea, from another team", true],
  ["31 Mar 2018", "TensorFlow.js core", "neural networks in my own language"],
  ["13 Apr 2020", "micrograd", "seven hours after the repository appeared"],
  ["11 Jan 2023", "nanoGPT", "two weeks after the repository appeared"],
];

function Stars() {
  const p = useEased(1500, 200);
  return (
    <>
      <Margin when="2017">What I starred on GitHub, before I could build it</Margin>
      <Title>The first two AI projects I starred both played games</Title>
      <At x={5} y={5} w={26}>
        <ol className="stars">
          {STARS.map(([d, name, what, ai], i) => (
            <li key={name} style={{ opacity: Math.min(1, Math.max(0, p * 9 - i)) }}>
              <time>{d}</time>
              <b>{ai ? <Mark>{name}</Mark> : name}</b>
              <span>{what}</span>
            </li>
          ))}
        </ol>
      </At>
      <At x={5} y={13.5} w={22}>
        <p className="lead">In January 2018 I starred a network that turns a design into code. Eight years later that is how I work.</p>
      </At>
    </>
  );
}

function Neuron() {
  const { active, narrow, still } = useStage();
  const [seed, setSeed] = useState(4);
  const steps = useMemo(() => train(seed), [seed]);
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!active) return;
    if (still) {
      setI(steps.length - 1);
      return;
    }
    let id = 0;
    const start = performance.now() + 700;
    const tick = (now: number) => {
      const k = Math.min(steps.length - 1, Math.max(0, Math.floor(((now - start) / 4200) * steps.length)));
      setI(k);
      if (k < steps.length - 1) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [active, still, steps]);
  const s = steps[i];
  const done = i === steps.length - 1;
  return (
    <>
      <Margin when="Aug 2017">The circle with a question mark is flower 55.</Margin>
      <Title>My first AI was one neuron, built from scratch</Title>
      <At x={5} y={4.25} w={12}>
        <NeuronPlot step={s} solved={done} narrow={narrow} />
      </At>
      <At x={20} y={4} w={9}>
        <NeuronDrawing step={s} narrow={narrow} />
      </At>
      <At x={20} y={10.25} w={11} className="readout">
        <p>
          <b>{fmt(s.n)}</b> steps
        </p>
        <p>
          <b>
            {s.right}/{46}
          </b>{" "}
          right
        </p>
      </At>
      <At x={20} y={11.25} w={7}>
        <CostCurve steps={steps} upTo={i} />
      </At>
      <At x={27.5} y={12.55} w={4} className="press-at">
        <button type="button" className="press" onClick={() => (setI(0), setSeed((v) => v + 1))}>
          Again
        </button>
      </At>
      <Source>
        It runs in your browser, on the training flowers from <a href="https://github.com/smakosh/Perceptron-neural-net-from-scratch">my repository</a> and the learning rate from <a href="https://smakosh.com/blog/build-your-perceptron">the article</a>. My notebook used four measurements and got all 54 test flowers right.
      </Source>
    </>
  );
}

function Talk() {
  return (
    <>
      <Margin when="3 Apr 2018" />
      <At x={5} y={1} w={16}>
        <Shot src="talk" alt="Ismail at a lectern, giving a talk about the perceptron" ratio="16 / 9" />
      </At>
      <At x={22} y={6} w={9} up className="title-at">
        <h2>Eight months later I explained it on a stage</h2>
      </At>
      <At x={22} y={7} w={8.5}>
        <p className="lead">The talk was called “The Perceptron: understanding the maths under the hood”. It started with an unknown flower and ended with a working neuron.</p>
      </At>
      <At x={5} y={12.5} w={26} className="row3">
        <Figure n="18 months">of teaching myself design and code when I wrote about how I did it, in March 2017</Figure>
        <Figure n="28 July 2017">first commit in the neuron’s repository</Figure>
        <Figure n="12 August 2017">the article, on my blog</Figure>
      </At>
      <Source>
        From <a href="https://smakosh.com/blog/how-I-learned-design-and-dev">How I taught myself design and development in 18 months</a>, <a href="https://github.com/smakosh/Perceptron-neural-net-from-scratch">the repository</a> and <a href="https://smakosh.com/blog/build-your-perceptron">the article</a>.
      </Source>
    </>
  );
}

function Hashtags() {
  return (
    <>
      <Margin when="2018, 2019">Look down: the whole line is true for the first time.</Margin>
      <Title w={14} y={5}>
        A photo goes in. Hashtags come out.
      </Title>
      <At x={5} y={6} w={13}>
        <p className="lead">It began at freeCodeCamp’s JAMstack hackathon, where my team came second. I turned the part I liked into AI Hashtags, a React Native app.</p>
      </At>
      <At x={20} y={2} w={11}>
        <Shot src="hashtags" alt="AI Hashtags on two phones, next to its logo" ratio="4 / 3" />
      </At>
      <At x={5} y={11.5} w={26} className="row3">
        <Figure n="under 8 h">from a design to a working app</Figure>
        <Figure n="2 stores">Android and iOS</Figure>
        <Figure n="4 languages">English, Spanish, Chinese and Arabic</Figure>
      </At>
      <Source>
        From <a href="https://smakosh.com/blog/2018-year-review">2018 in review</a> and <a href="https://smakosh.com/blog/solving-hashtags-problems">Why I built AI Hashtags</a>. Clarifai did the looking.
      </Source>
    </>
  );
}

function Gap() {
  const { narrow } = useStage();
  const p = useProgress(2400, 250);
  return (
    <>
      <Margin when="2020 to 2024">The last three words are still in pencil.</Margin>
      <Title>Then five years of everything except the last three words</Title>
      <At x={5} y={5} w={26}>
        <Calendar p={p} from={2020} to={2024} narrow={narrow} />
      </At>
      <At x={5} y={11.25} w={26} className="row3">
        <Figure n={g.own.from2020to2024}>public repositories of my own from those years. Not one is about AI.</Figure>
        <Figure n="Next.js, React, web3">storefronts, design systems, wallets and a guide to rolling your own auth</Figure>
        <Figure n="11 Jan 2023">I star nanoGPT, still watching from the side</Figure>
      </At>
      <Source>Each mark is a day with a GitHub contribution, darker with more. Public and private.</Source>
    </>
  );
}

function Tries() {
  return (
    <>
      <Margin when="Feb to Apr 2025">Nine weeks from the first to the third</Margin>
      <Title>Then three AI products in nine weeks</Title>
      <At x={5} y={5} w={8} className="try">
        <time>9 February</time>
        <h3>A job board for AI agents</h3>
        <p>You post the work, an agent takes it. My to-do list said the agent should be paid once its pull request is merged.</p>
      </At>
      <At x={14} y={5} w={8} className="try">
        <time>11 March</time>
        <h3>Analytics for prompts</h3>
        <p>What do models say about your brand? The first commit message was “road to M ARR”.</p>
      </At>
      <At x={23} y={5} w={8} className="try kept">
        <time>12 April</time>
        <h3>
          <Mark>LLM Gateway</Mark>
        </h3>
        <p>One API in front of every model, with Luca Steeb. Pull request number 1 is mine, two hours after the repository was created.</p>
      </At>
      <At x={5} y={14} w={26} up className="big">
        <p>One of them stuck.</p>
      </At>
    </>
  );
}

function Gateway() {
  return (
    <>
      <Margin when="Since Apr 2025">Two founders, no funding when we started</Margin>
      <At x={5} y={1} w={15}>
        <a href="https://llmgateway.io">
          <Shot src="llmgateway" alt="The LLM Gateway home page: One API. Every AI model." />
        </a>
      </At>
      <At x={21} y={5} w={10} up className="title-at">
        <h2>LLM Gateway</h2>
      </At>
      <At x={21} y={5.75} w={10}>
        <p className="lead">One open-source API in front of more than 300 models. Luca leads the gateway. I look after the apps, the billing and finding customers.</p>
      </At>
      <At x={5} y={11.75} w={26} className="row4">
        <Figure n={fmt(g.gateway.opened)}>pull requests from me, {fmt(g.gateway.merged)} merged</Figure>
        <Figure n={fmt(g.gateway.stars)}>GitHub stars</Figure>
        <Figure n="214 billion">tokens routed for customers in the first year</Figure>
        <Figure n="34.4 million">requests answered in the first year</Figure>
      </At>
      <Source>
        First-year figures are the ones I published in <a href="https://smakosh.com/blog/building-llm-gateway">How we built LLM Gateway</a>. The rest was counted on 24 December 2026.
      </Source>
    </>
  );
}

const FIRST: [string, string, string][] = [
  ["Cursor", "5 June 2025", "Implement the business logic for the chatbot using our gateway API"],
  ["Claude Code", "22 October 2025", "In apps/playground: Something is causing an API route to be called multiple times..."],
  ["Codex", "19 March 2026", "Hi"],
  ["opencode", "17 April 2026", "Go through this project and summarize the tech used"],
  ["Empryo", "7 May 2026", "Hello"],
];

function First() {
  const p = useProgress(3400, 300);
  return (
    <>
      <Margin when="2025, 2026">They get shorter.</Margin>
      <Title>The first thing I typed to each of them</Title>
      <At x={5} y={4.75} w={26}>
        <ol className="first">
          {FIRST.map(([who, when, what], i) => {
            const q = Math.min(1, Math.max(0, p * 5 - i));
            return (
              <li key={who}>
                <b>{who}</b>
                <time>{when}</time>
                <q aria-label={what}>
                  <span aria-hidden>{what.slice(0, Math.round(what.length * q))}</span>
                </q>
              </li>
            );
          })}
        </ol>
      </At>
      <Source>The oldest prompt each tool still has on this Mac.</Source>
    </>
  );
}

function Homes() {
  const { narrow } = useStage();
  const p = useProgress(2600, 200);
  return (
    <>
      <Margin when="Nineteen months">One square up is 100 prompts.</Margin>
      <Title y={2.75}>{fmt(prompts.total)} prompts, and I changed tools three times</Title>
      <At x={5} y={3.75} w={24.4}>
        <PromptBars p={p} narrow={narrow} />
      </At>
      <At x={5.25} y={4.25} w={9} className="legend">
        <AgentLabel agent="Cursor">Cursor</AgentLabel>
        <AgentLabel agent="Claude Code">Claude Code</AgentLabel>
        <AgentLabel agent="Codex">Codex</AgentLabel>
        <AgentLabel agent="opencode">opencode and DevPass Code</AgentLabel>
        <AgentLabel agent="Empryo">Empryo, which I help build</AgentLabel>
      </At>
      <Source>Every prompt these tools still have on this Mac, slash commands included. The {fmt(prompts.leftOut)} that agents wrote to each other are left out.</Source>
    </>
  );
}

function Words() {
  const p = useProgress(2600, 300);
  const rows: [string, number, string?][] = [
    ["wtf", said.wtf, "var(--red)"],
    ["pushed?", said["pushed?"]],
    ["did u push?", said["did u push?"]],
    ["thanks", said.thanks],
  ];
  return (
    <>
      <Margin when="What I type">Commands aside, about half of my prompts are ten words or shorter.</Margin>
      <Title>
        I typed wtf {said.wtf} times, and thanks once
      </Title>
      <At x={5} y={5} w={26} className="tallies">
        {rows.map(([w, n, c]) => (
          <div key={w}>
            <b className="typed">{w}</b>
            <span>
              <Tally n={n} p={p * (said.wtf / n)} color={c} />
            </span>
            <b className="n">{n}</b>
          </div>
        ))}
      </At>
      <At x={5} y={12.75} w={26} className="row3">
        <Figure n={fmt(said.goals)}>goals set with /goal, so the agent keeps working instead of stopping early</Figure>
        <Figure n={fmt(said.exit)}>times I typed exit or /exit</Figure>
        <Figure n={`${prompts.streak.days} days`}>in a row with a prompt, 20 August to 1 November 2026</Figure>
      </At>
      <Source>Prompts containing wtf, prompts that say exactly “pushed?” or “did u push?”, and prompts that open with thanks. Quotes and pasted text don’t count.</Source>
    </>
  );
}

function Hours() {
  const { narrow } = useStage();
  const p = useProgress(1900, 200);
  return (
    <>
      <Margin when="When I type">Swedish time, wherever I was</Margin>
      <At x={4.5} y={1.75} w={13}>
        <Clock p={p} narrow={narrow} />
      </At>
      <At x={19} y={5} w={12} up className="title-at">
        <h2>Ten in the evening, on a Sunday</h2>
      </At>
      <At x={19} y={6.25} w={11}>
        <Week p={p} narrow={narrow} />
      </At>
      <Source>All {fmt(prompts.total)} prompts, June 2025 to December 2026.</Source>
    </>
  );
}

function Tokens() {
  const { narrow } = useStage();
  const p = useProgress(2600, 200);
  const once = Math.round((tokens.empryo + tokens.codex + tokens.cursor + tokens.opencode + claudeOnce) / 1e9);
  return (
    <>
      <Margin when="Tokens">The squares, and the one in {oneIn}, are Empryo’s own meter: {billions(tokens.empryo)} billion tokens</Margin>
      <Title>
        About {once} billion tokens on record. The model wrote one in {oneIn}.
      </Title>
      <At x={5} y={5} w={12}>
        <TokenField p={p} narrow={narrow} />
      </At>
      <At x={19} y={5} w={12} className="stack">
        <Figure n={`${reread} in ${oneIn}`}>are the same context, read again from cache</Figure>
        <Figure n={`$${fmt(tokens.empryoCost)}`}>is what Empryo’s share would cost at API prices. Most of it ran on subscriptions.</Figure>
        <Figure n={`$${fmt(tokens.empryoCostNoCache)}`}>is the same work without prompt caching</Figure>
      </At>
      <At x={5} y={13} w={26} className="split">
        <p><b>{billions(tokens.empryo)}</b> Empryo</p>
        <p><b>≈{Math.round(claudeOnce / 1e9)}</b> Claude Code</p>
        <p><b>{billions(tokens.codex)}</b> Codex</p>
        <p><b>{billions(tokens.cursor)}</b> Cursor</p>
        <p className="unit">billion tokens</p>
      </At>
      <Source>Claude Code’s own counter adds up to {billions(tokens.claudeCounter)} billion, but it counts one answer several times. In the transcripts I still have, {Math.round(tokens.claudeOnceShare * 100)}% was real, so I halved it. It has nothing for the days behind {Math.round(lostShare * 100)}% of my prompts to it, so the real total is higher.</Source>
    </>
  );
}

const STOPS: [string, string][] = [
  ["I ask", "About half the time in ten words or fewer"],
  ["It reads", "One rules file, 92 skills and its own notes from last time"],
  ["It builds", "In its own copy of the project, next to other agents"],
  ["Another one reviews", "An agent that never saw the work reads every change"],
  ["It proves it", "Tests, screenshots, the real app in a real browser"],
  ["I decide", "Merge, or send it back"],
];

function Work() {
  const p = useEased(2200, 250);
  return (
    <>
      <Margin when="Now">Counted in Empryo, almost all since 24 September</Margin>
      <Title>How one job runs today</Title>
      <At x={5} y={5.75} w={26} className="stops">
        <i className="thread-line" style={{ transform: `scaleX(${p})` }} />
        {STOPS.map(([a, b], i) => (
          <div key={a} style={{ opacity: Math.min(1, Math.max(0, p * 7 - i)) }} className={i === 0 || i === 5 ? "me" : "ai"}>
            <i />
            <h3>{a}</h3>
            <p>{b}</p>
          </div>
        ))}
      </At>
      <At x={5} y={12} w={26} className="row4">
        <Figure n={fmt(journey.sessions.toolCalls)}>tool calls</Figure>
        <Figure n={fmt(journey.sessions.helpers)}>helper agents my agents sent out</Figure>
        <Figure n={fmt(journey.sessions.computerUse)}>times they used an app on my Mac, often with a second pointer so I could keep mine</Figure>
        <Figure n={fmt(tokens.empryoCalls)}>calls to a model</Figure>
      </At>
    </>
  );
}

function Alone() {
  return (
    <>
      <Margin when="Oct to Dec 2026">Each one has its own write-up.</Margin>
      <Title>What happened when I let them run</Title>
      <At x={5} y={4.5} w={8.25} className="run">
        <a href="https://smakosh.com/blog/zeus-qa-feature-factory">
          <Shot src="factory" alt="Slides about the feature factory: 17 pull requests merged in 42.1 hours" />
          <b>42 hours</b>
          <span>A factory of agents raised 17 pull requests for ZeusQA and merged all 17. $888 at API prices.</span>
        </a>
      </At>
      <At x={13.9} y={4.5} w={8.25} className="run">
        <a href="https://smakosh.com/blog/fifty-ai-personas-usability-test">
          <Shot src="personas" alt="Slides about fifty AI personas testing Lounge" />
          <b>12 minutes</b>
          <span>Fifty AI personas went through my product and found a billing bug I had never seen. $27.48.</span>
        </a>
      </At>
      <At x={22.75} y={4.5} w={8.25} className="run">
        <a href="https://smakosh.com/blog/predicting-airline-earnings">
          <Shot src="airline" alt="A report comparing airline earnings forecasts" />
          <b>7 quarters</b>
          <span>An agent rebuilt an airline’s revenue to within 0.22% on average, from its public traffic reports.</span>
        </a>
      </At>
    </>
  );
}

function Routine() {
  const { narrow } = useStage();
  const p = useProgress(2400, 250);
  return (
    <>
      <Margin when="Routines">Claude runs these in the cloud, on a schedule.</Margin>
      <Title>{JANUARY} runs are planned for January. I start none of them.</Title>
      <At x={5} y={4.25} w={26}>
        {narrow ? (
          <ol className="stars">
            {routines.map((r) => (
              <li key={r.name}>
                <time>{r.when}</time>
                <b>{r.name}</b>
                <span>{r.does}</span>
              </li>
            ))}
          </ol>
        ) : (
          <Routines p={p} />
        )}
      </At>
      <At x={5} y={14} w={24}>
        <p className="lead">A scheduled job becomes a routine only when it needs a model. The rest stays plain code, like the two traffic reports I moved back.</p>
      </At>
      <Source>My ten active routines on claude.ai, 24 December 2026. The small marks are the watcher, twelve times a day.</Source>
    </>
  );
}

function Marketing() {
  const { narrow } = useStage();
  const p = useProgress(2200, 250);
  const { blog, changelog } = marketing.repository;
  return (
    <>
      <Margin when="Marketing">One square up is 5,000 people arriving from Google in a quarter.</Margin>
      <Title>Agents do most of the marketing work. I check it.</Title>
      <At x={5} y={4.75} w={14}>
        <Google p={p} narrow={narrow} />
      </At>
      <At x={21} y={4.5} w={10} className="stack">
        <Figure n={`${blog} and ${changelog}`}>blog posts and changelog entries on llmgateway.io, next to guides, comparison pages, launch films and SEO audits</Figure>
        <Figure n={`${marketing.tools.feb2026} to ${fmt(marketing.tools.sep2026)}`}>people a month on the free tools, February to September 2026. They read the live model list, so one new model updates them all.</Figure>
        <Figure n={<span className="wrong-number">11 days</span>}>is what the first audit saw of 17 months. The agent had opened the wrong project, and I caught it.</Figure>
      </At>
      <Source>
        Visitors from PostHog; the last bar stops on 27 September. This shows what happened, not what caused it. More in <a href="https://smakosh.com/blog/llm-gateway-marketing-takeaways">the article</a> and <a href="https://smakosh.github.io/llmgateway-marketing-report/presentation.html">its slides</a>.
      </Source>
    </>
  );
}

function Output() {
  const { narrow } = useStage();
  const p = useProgress(2800, 200);
  return (
    <>
      <Margin when="2017 to 2026">One small square is one pull request.</Margin>
      <Title>
        My best year by hand was {byHand} pull requests. This year: {fmt(thisYear)}.
      </Title>
      <At x={5} y={6} w={14}>
        <p className="lead">
          I opened {fmt(g.prs)} in ten years, in {g.repos} repositories, and {fmt(g.merged)} were merged. The yellow years are the ones with coding agents.
        </p>
      </At>
      <At x={5} y={4.5} w={26}>
        <PullRequests p={p} narrow={narrow} />
      </At>
    </>
  );
}

function Days() {
  const { narrow } = useStage();
  const p = useProgress(2800, 200);
  return (
    <>
      <Margin when="Ten years">{fmt(g.contributions)} contributions</Margin>
      <Title>I work about as many days as I did in 2018</Title>
      <At x={5} y={4.5} w={26}>
        <Calendar p={p} narrow={narrow} />
      </At>
      <Source>
        Days with a contribution, until 23 December 2026. 2018 had {fmt(commits[2018])} commits on {active[2018]} days, 2026 has {fmt(commits[2026])} on {active[2026]} so far. More commits is not the same as better work.
      </Source>
    </>
  );
}

function Oss() {
  const { narrow } = useStage();
  const p = useProgress(2600, 200);
  return (
    <>
      <Margin when="Open source">One dot is one merge.</Margin>
      <Title>
        {g.oss.merged} merges into {g.oss.repos} projects that aren’t mine
      </Title>
      <At x={5} y={4.5} w={26}>
        <Merges p={p} narrow={narrow} />
      </At>
      <At x={5} y={14} w={26} className="row3 tight">
        <Figure n={fmt(g.reviewed)}>pull requests by other people that I reviewed</Figure>
        <Figure n={fmt(g.issues)}>issues I opened</Figure>
        <Figure n={fmt(g.own.stars)}>stars on {g.own.repos} public repositories of my own</Figure>
      </At>
    </>
  );
}

const MADE: [string, string, string, string][] = [
  ["devpass", "DevPass", "One subscription for coding agents", "https://devpass.llmgateway.io"],
  ["airside", "Airside", "Where model providers list their models", "https://airside.llmgateway.io"],
  ["clanker", "Clanker Support", "A support agent that answers from your docs", "https://clankersupport.com"],
  ["zeus", "ZeusQA", "Describe a test, a real browser runs it", "https://zeusqa.ai"],
  ["roomkit", "Roomkit", "Furnish a room before buying a chair", "https://smakosh.github.io/roomkit-build-story/"],
  ["lounge", "Lounge", "Chat, image and video studios on the web. The iPhone app is in beta.", "https://lounge.llmgateway.io"],
];

function Made() {
  return (
    <>
      <Margin when="Shipped">With friends, and with agents</Margin>
      <Title>“By making web and mobile apps”</Title>
      <At x={5} y={4.25} w={26} className="made">
        {MADE.map(([s, n, d, u]) => (
          <a key={s} href={u}>
            <Shot src={s} alt={`${n}: ${d}`} ratio="16 / 9" />
            <b>{n}</b>
            <span>{d}</span>
          </a>
        ))}
      </At>
    </>
  );
}

const FUN: [string, string, string, string?][] = [
  ["tv", "A home screen for my TV", "Six tiles instead of the adverts. Two days, $174 of tokens.", "https://smakosh.com/blog/replacing-samsung-tv-home-screen-with-ai"],
  ["noise", "The neighbour’s bass, measured", "Records a noise through the wall, names it and masks it."],
  ["light", "The lights at home, on a canvas", "Every room is a card that glows in the colour of its lamps."],
  ["speaker", "An Echo that is just a speaker", "Radio, my own files, and any model to talk to."],
  ["compass", "Waypoint", "Picks the country my internet comes out of, from the menu bar.", "https://github.com/smakosh/waypoint"],
  ["tag", "unreplaceable", "Renames your code to words that make agents nervous. Reversible.", "https://github.com/smakosh/unreplaceable"],
  ["dish", "Starlink Prices", "What satellite internet costs in each country.", "https://starlink-prices.com"],
  ["pencil", "A drawing app", "June 2025, one conversation with Cursor, 389 messages.", "https://github.com/smakosh/vibecoded-tetris"],
];

function Fun() {
  return (
    <>
      <Margin when="Side quests">“Real life problems”</Margin>
      <Title>And the things nobody asked for</Title>
      <At x={5} y={4.25} w={26} className="fun">
        {FUN.map(([icon, n, d, u]) => (
          <div key={n}>
            <Sketch name={icon} />
            <h3>{u ? <a href={u}>{n}</a> : n}</h3>
            <p>{d}</p>
          </div>
        ))}
      </At>
    </>
  );
}

const WRONG: [string, string, string][] = [
  ["484,833 flights", "I took them from EUROCONTROL to predict an airline’s earnings. Leaving them all out changed nothing.", "https://smakosh.com/blog/predicting-airline-earnings"],
  ["Three approvals", "Three reviewing agents passed a change that could freeze a server for three seconds. The fourth caught it.", "https://smakosh.com/blog/zeus-qa-feature-factory"],
  ["Eight, or seven", "I wrote that eight personas hit a bug. The records said seven.", "https://smakosh.com/blog/fifty-ai-personas-usability-test"],
  ["One word", "I told the agent my TV runs Android. It runs Tizen. Twenty minutes gone.", "https://smakosh.com/blog/replacing-samsung-tv-home-screen-with-ai"],
];

function Wrong() {
  return (
    <>
      <Margin when="In red" />
      <Title>What went wrong</Title>
      <At x={5} y={5} w={26} className="wrong">
        {WRONG.map(([n, d, u]) => (
          <a key={n} href={u}>
            <b>{n}</b>
            <span>{d}</span>
          </a>
        ))}
      </At>
    </>
  );
}

const RULES: [string, string][] = [
  ["Finish the job", "Connect it everywhere and remove what it replaced."],
  ["Look it up today", "What a model remembers is out of date."],
  ["Show the bug first", "Then fix it, then show it gone."],
  ["Measure both sides", "Same way, before and after. Never round in your favour."],
  ["Pass or fail", "“Pass with a minor issue” is a fail."],
  ["Write down why", "The next agent should never have to learn it again."],
];

function Rules() {
  return (
    <>
      <Margin when="Rules">Written after an agent got it wrong</Margin>
      <Title>The page every agent of mine reads first</Title>
      <At x={5} y={5} w={26} className="rules">
        {RULES.map(([n, d]) => (
          <div key={n}>
            <h3>{n}</h3>
            <p>{d}</p>
          </div>
        ))}
      </At>
    </>
  );
}

function Close() {
  const p = useProgress(3600, 500);
  return (
    <>
      <Margin when="24 Dec 2026" />
      <At x={5} y={2.25} w={25.5} className="hand">
        <Line marked={(k) => Math.min(1, Math.max(0, p * 18 - k))} />
      </At>
      <At x={5} y={12} w={24} up className="cover-title">
        <h1>It was a wish. Now it is a job description.</h1>
      </At>
      <At x={5} y={13} w={24} className="links">
        <a href="https://smakosh.com">smakosh.com</a>
        <a href="https://github.com/smakosh">github.com/smakosh</a>
        <a href="https://x.com/smakosh">x.com/smakosh</a>
        <a href="https://llmgateway.io">llmgateway.io</a>
      </At>
    </>
  );
}

function Method() {
  const { narrow } = useStage();
  const p = useProgress(1600, 250);
  return (
    <>
      <Margin when="Sources">My logs and GitHub were read on 24 December 2026.</Margin>
      <Title>How this was counted</Title>
      <At x={5} y={4.25} w={8.25} className="method">
        <h3>GitHub</h3>
        <p>Pull requests, reviews, issues and commits come from its search, which only sees repositories I can still open. Contributions come from my profile, stars and blog posts from the repositories.</p>
        <h3>Prompts</h3>
        <p>
          The history files of Cursor, Claude Code, Codex, opencode, DevPass Code and Empryo on one Mac. Cursor starts on 5 June 2025, so earlier use is missing. Empryo keeps repeats once. {prompts.cursorFixButton} came from Cursor’s fix button, and another assistant wrote a few dozen in December.
        </p>
      </At>
      <At x={13.9} y={4.25} w={8.25} className="method">
        <h3>Tokens and cost</h3>
        <p>
          Empryo has metered every call since September. Codex keeps a counter per session. Claude Code’s counter books one answer several times, so I halved its share. It has nothing for the red days below, so the real total is higher. Costs are list prices, not what I paid.
        </p>
        <h3>Agents at work</h3>
        <p>Tool calls, helpers and computer use come from Empryo’s session files, which start on 24 September.</p>
      </At>
      <At x={5} y={13.55} w={26} className="lost">
        <p>My prompts to Claude Code, one bar a day. Its token counter has nothing for the red days, and only part of a few next to them.{narrow && ` Red: ${MISSING}.`}</p>
        <ClaudeDays p={p} narrow={narrow} />
      </At>
      <At x={22.75} y={4.25} w={8.25} className="method">
        <h3>Other sources</h3>
        <p>The flights come from EUROCONTROL, the visitors from PostHog until 27 September, and the routines from claude.ai. My first 18 months, AI Hashtags, LLM Gateway’s first year, the long runs and the TV are from my articles, linked on their slides.</p>
        <h3>Made by</h3>
        <p>
          Empryo running Claude Opus 5.6, in one session. The handwriting is mine, lifted from the photo. The counting scripts and the totals are <a href="https://github.com/smakosh/ai-journey">on GitHub</a>.
        </p>
      </At>
    </>
  );
}

export const SLIDES: Slide[] = [
  { id: "line", name: "One line in a notebook", tone: "paper", lit: [], Body: Cover, className: "cover", bare: true },
  { id: "page", name: "The page", tone: "paper", lit: PROMISE, Body: Pens },
  { id: "stars", name: "What I starred first", tone: "paper", lit: PROMISE, Body: Stars },
  { id: "neuron", name: "One neuron", tone: "paper", lit: [...PROMISE, 9, 10], marked: AI, Body: Neuron },
  { id: "stage", name: "On a stage", tone: "paper", lit: [...PROMISE, 9, 10], marked: AI, Body: Talk },
  { id: "hashtags", name: "AI Hashtags", tone: "paper", lit: [...PROMISE, ...PROBLEMS, ...CODE, ...APPS], marked: AI, Body: Hashtags },
  { id: "gap", name: "Five years without the last three words", tone: "paper", lit: [...PROMISE, ...PROBLEMS, ...CODE, ...APPS], Body: Gap },
  { id: "tries", name: "Three tries in nine weeks", tone: "paper", lit: ALL.slice(0, 15), marked: AI, Body: Tries },
  { id: "gateway", name: "LLM Gateway", tone: "paper", lit: ALL.slice(0, 15), marked: AI, Body: Gateway },
  { id: "first-words", name: "First words", tone: "carbon", lit: ALL.slice(0, 15), marked: AI, Body: First },
  { id: "tools", name: `${fmt(prompts.total)} prompts`, tone: "carbon", lit: ALL.slice(0, 15), marked: AI, Body: Homes },
  { id: "words", name: "What I type", tone: "carbon", lit: ALL.slice(0, 15), marked: AI, Body: Words },
  { id: "hours", name: "When I type", tone: "carbon", lit: ALL.slice(0, 15), marked: AI, Body: Hours },
  { id: "tokens", name: "About 50 billion tokens", tone: "carbon", lit: ALL.slice(0, 15), marked: AI, Body: Tokens },
  { id: "work", name: "How one job runs", tone: "carbon", lit: ALL.slice(0, 15), marked: AI, Body: Work },
  { id: "alone", name: "Letting them run", tone: "carbon", lit: ALL.slice(0, 15), marked: AI, Body: Alone },
  { id: "routines", name: "Routines", tone: "carbon", lit: ALL.slice(0, 15), marked: AI, Body: Routine },
  { id: "marketing", name: "Marketing", tone: "carbon", lit: ALL.slice(0, 15), marked: AI, Body: Marketing },
  { id: "pull-requests", name: `${byHand}, then ${fmt(thisYear)}`, tone: "paper", lit: ALL.slice(0, 15), marked: AI, Body: Output },
  { id: "days", name: "The same days", tone: "paper", lit: ALL.slice(0, 15), marked: AI, Body: Days },
  { id: "open-source", name: "Open source", tone: "paper", lit: ALL.slice(0, 15), marked: AI, Body: Oss },
  { id: "apps", name: "Web and mobile apps", tone: "paper", lit: ALL.slice(0, 11), marked: APPS, Body: Made },
  { id: "side-quests", name: "Side quests", tone: "paper", lit: ALL, marked: PROBLEMS, Body: Fun },
  { id: "wrong", name: "What went wrong", tone: "paper", lit: ALL.slice(0, 15), marked: AI, Body: Wrong },
  { id: "rules", name: "The rules", tone: "paper", lit: ALL.slice(0, 15), marked: AI, Body: Rules },
  { id: "now", name: "The line, today", tone: "paper", lit: ALL, marked: ALL, Body: Close, className: "close", bare: true },
  { id: "sources", name: "How this was counted", tone: "paper", lit: ALL, Body: Method, bare: true },
];
