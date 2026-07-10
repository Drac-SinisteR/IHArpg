import { Router, type IRouter } from "express";
import healthRouter from "./health";
import statsRouter from "./stats";
import boostRouter from "./boost";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/stats", statsRouter);
router.use("/boost", boostRouter);

export default router;
