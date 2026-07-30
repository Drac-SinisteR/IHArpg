import { Router, type IRouter } from "express";
import healthRouter from "./health";
import statsRouter from "./stats";
import boostRouter from "./boost";
import playerBoostRouter from "./playerBoost";
import chatRouter from "./chat";
import marketRouter from "./market";
import saveRouter from "./save";
import whopRouter from "./whop";
import sessionRouter from "./session";
import tradeRouter from "./trade";
import meadowRouter from "./meadow";
import omegaBoostRouter from "./omegaBoost";
import gatherEventRouter from "./gatherEvent";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/stats", statsRouter);
router.use("/boost", boostRouter);
router.use("/boost", playerBoostRouter);
router.use("/chat", chatRouter);
router.use("/market", marketRouter);
router.use("/save", saveRouter);
router.use("/whop", whopRouter);
router.use("/session", sessionRouter);
router.use("/trade", tradeRouter);
router.use("/meadow", meadowRouter);
router.use("/omega-boost", omegaBoostRouter);
router.use("/gather-event", gatherEventRouter);

export default router;
