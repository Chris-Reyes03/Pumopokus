export default function Logo({ className = 'size-7', lightSrc = '/logo.svg' }) {
  return (
    <>
      <img
        src={lightSrc}
        alt=""
        aria-hidden="true"
        className={`${className} object-contain dark:hidden`}
      />
      <img
        src="/logo-white.svg"
        alt=""
        aria-hidden="true"
        className={`${className} hidden object-contain dark:block`}
      />
    </>
  )
}
