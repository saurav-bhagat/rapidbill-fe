// Official artwork, stored locally without modifying the badges:
// https://developer.apple.com/assets/elements/badges/download-on-the-app-store.svg
// https://play.google.com/intl/en_us/badges/static/images/badges/en_badge_web_generic.png
const APP_STORE = 'https://apps.apple.com/us/app/rapidbill-super-easy-billing/id6837931455'
const GOOGLE_PLAY = 'https://play.google.com/store/apps/details?id=in.therapidbill.app&hl=en_IN'
const asset = (name: string) => `${import.meta.env.BASE_URL}store-badges/${name}`
const linkClass = 'inline-flex h-[60px] shrink-0 items-center justify-center rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current'

export function StoreBadges({ centered = false }: { centered?: boolean }) {
  return (
    <div role="group" aria-label="Download RapidBill" className={`flex flex-wrap items-center gap-2 ${centered ? 'justify-center' : '-ml-2'}`}>
      <a href={APP_STORE} target="_blank" rel="noopener noreferrer" className={`${linkClass} px-2`}>
        <img src={asset('app-store.svg')} alt="Download on the App Store" width="120" height="40" className="h-10 w-auto" />
      </a>
      <a href={GOOGLE_PLAY} target="_blank" rel="noopener noreferrer" className={linkClass}>
        {/* Google's artwork includes its own clear space; keep it intact. */}
        <img src={asset('google-play.png')} alt="Get it on Google Play" width="646" height="250" className="h-[60px] w-auto" />
      </a>
    </div>
  )
}
