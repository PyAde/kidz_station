import search from '../../assets/icons/search.svg';
import pin from '../../assets/icons/pin.svg';
import eye from '../../assets/icons/eye.svg';

const icons = { search, pin, eye };
export default function Icon({ name, size = 24 }) {
  return <span className="icon" style={{ width: size, height: size }} aria-hidden="true"><img src={icons[name]} alt="" /></span>;
}
