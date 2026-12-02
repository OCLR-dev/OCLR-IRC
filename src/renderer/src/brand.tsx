import liruIcon from '../../../resources/icons/liru-256.png'
import oclrWordmark from '../../../resources/icons/oclr-wordmark.svg'

export function BrandIcon() {
  return <img className="brand-symbol" src={liruIcon} alt="" aria-hidden="true" width={40} height={40} draggable={false} />
}

export function BrandWordmark() {
  return <img className="brand-wordmark" src={oclrWordmark} alt="OCLR" draggable={false} />
}
