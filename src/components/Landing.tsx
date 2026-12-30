import { Sleeper, Star } from '../art'
import { Button } from '../ui'

export default function Landing({ onUpload, onManual }: { onUpload: () => void; onManual: () => void }) {
  return (
    <div className="grid items-center gap-6 lg:grid-cols-2 lg:gap-10">
      <div>
        <h1 className="font-display text-[clamp(3rem,14vw,6.2rem)] uppercase leading-[0.92]">Class today? Maybe not.</h1>
        <p className="mt-4 max-w-md text-lg font-medium">Know your attendance. Calculate your bunks. Make questionable academic decisions with mathematical confidence.</p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <Button onClick={onUpload}>Upload my attendance</Button>
          <Button tone="lime" onClick={onManual}>Calculate manually</Button>
        </div>
      </div>
      <div className="relative rounded-[2.5rem] border-[2.5px] border-ink bg-blue p-3">
        <Sleeper className="mx-auto w-full max-w-md" />
        <Star className="absolute -right-2 -top-4 w-14 rotate-12" />
        <p className="absolute -bottom-4 left-4 -rotate-3 rounded-xl border-[2.5px] border-ink bg-yellow px-4 py-2 font-bold">Calculate less. Bunk smarter.</p>
      </div>
    </div>
  )
}
