import WelcomeStatus from "./WelcomeStatus";
import {paddleRuntime} from "../lib/paddle-environment";
export const dynamic="force-dynamic";
export default function Welcome(){return <WelcomeStatus sandbox={paddleRuntime()?.mode!=="production"}/>;}
