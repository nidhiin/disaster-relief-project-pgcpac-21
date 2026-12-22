import '@fontsource-variable/nunito';
import { Link } from 'react-router';
import { Button } from '@repo/ui/components/button';
import { CampScene, Tent } from '@/components/camp-scene';
import { useAuth } from '@/contexts/auth-context';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { PATHS } from '@/routes/paths';

/** A chunky button that presses down when clicked. */
const PRIMARY =
  'h-14 rounded-full bg-coral px-9 text-xl font-extrabold text-white shadow-[0_6px_0_var(--color-coral-shade)] hover:bg-coral active:translate-y-1 active:shadow-[0_2px_0_var(--color-coral-shade)]';

const STEPS = [
  {
    title: 'A disaster is recorded',
    text: 'An administrator notes what happened and how serious it is.',
    art: (
      <svg viewBox="0 0 220 130" aria-hidden="true" className="h-32 w-auto">
        <path d="M62 82a26 26 0 0 1 4-52 38 38 0 0 1 72-4 30 30 0 0 1 18 56Z" fill="#8aa0c8" />
        <path
          d="M74 96l-8 20M108 96l-8 20M142 96l-8 20"
          stroke="#4aa8e8"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    title: 'The hit areas go on the map',
    text: 'Each locality is pinned, with the number of people affected.',
    art: (
      <svg viewBox="0 0 220 130" aria-hidden="true" className="h-32 w-auto">
        <path d="M10 126 C60 70 150 70 210 126Z" className="fill-hill-near" />
        <path d="M110 100C84 70 80 58 80 46a30 30 0 0 1 60 0c0 12-4 24-30 54Z" fill="#ff7a59" />
        <circle cx="110" cy="46" r="11" fill="#fff" />
      </svg>
    ),
  },
  {
    title: 'Camps raise their flags',
    text: 'Managers keep the headcount current, so people can see where there is room.',
    art: (
      <Tent canvas="#ffc94d" shade="#eaae24" flag="#127a48" label="Open" className="!h-32 w-auto" />
    ),
  },
];

export function LandingPage() {
  useDocumentTitle('');
  const { status } = useAuth();
  const signedIn = status === 'authenticated';
  const action = (
    <Button asChild className={PRIMARY}>
      <Link to={signedIn ? PATHS.dashboard : PATHS.register}>
        {signedIn ? 'Go to dashboard' : 'Create an account'}
      </Link>
    </Button>
  );

  return (
    <div className="font-friendly text-ink">
      <section className="bg-sky flex flex-col overflow-hidden">
        <div className="mx-auto flex max-w-3xl flex-col items-center px-4 pt-[clamp(1rem,6svh,4rem)] pb-4 text-center">
          <h1 className="text-[clamp(2.25rem,min(11vw,9svh),4.5rem)] leading-[1.02] font-black tracking-tight text-balance">
            A safe place, found quickly.
          </h1>
          <p className="mt-4 mb-6 max-w-xl text-xl text-pretty opacity-80">
            See which relief camps are open near you and how much room they have.
          </p>
          {action}
        </div>
        <CampScene />
      </section>

      <section aria-labelledby="how" className="mx-auto w-full max-w-5xl px-4 py-20 text-center">
        <h2 id="how" className="text-4xl font-black tracking-tight text-balance">
          How a camp gets its flag
        </h2>
        <ol className="mt-12 grid gap-12 md:grid-cols-3">
          {STEPS.map((step) => (
            <li key={step.title} className="flex flex-col items-center">
              {step.art}
              <h3 className="mt-5 text-xl font-extrabold">{step.title}</h3>
              <p className="mt-2 max-w-xs text-lg text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-sky px-4 py-16 text-center">
        <h2 className="mb-8 text-3xl font-black tracking-tight text-balance md:text-4xl">
          Looking for shelter, or running it?
        </h2>
        {action}
      </section>
    </div>
  );
}
