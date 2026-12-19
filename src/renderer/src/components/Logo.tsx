import mark from '../assets/koverlay.png'

export function Logo({ size = 36 }: { size?: number }) {
  return <img className="logo" src={mark} width={size} height={size} alt="" />
}
