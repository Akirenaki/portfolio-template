// The homepage demonstration a project asks for with `showcase` (see
// data/showcases.js). An unknown or missing name draws nothing, and the card
// keeps its cover image.
import { FlightProfile } from "./FlightProfile";
import { ModuleTour } from "./ModuleTour";
import { ResolverPipeline } from "./ResolverPipeline";
import "./showcase.css";

const TYPES = { "module-tour": ModuleTour, "resolver-pipeline": ResolverPipeline, "flight-profile": FlightProfile };

export function Showcase({ showcase }) {
  const Kind = TYPES[showcase.type];
  return <Kind showcase={showcase} />;
}
