import { en as enBase } from "./en";
import { am as amBase } from "./am";
import { enMore } from "./en.more";
import { amMore } from "./am.more";
import { enFarm } from "./en.farm";
import { amFarm } from "./am.farm";
import { enMarket } from "./en.market";
import { amMarket } from "./am.market";
import { enAi } from "./en.ai";
import { amAi } from "./am.ai";
import { enLearn } from "./en.learn";
import { amLearn } from "./am.learn";
import { enSettings } from "./en.settings";
import { amSettings } from "./am.settings";

export const en: Record<string, string> = { ...enBase, ...enMore, ...enFarm, ...enMarket, ...enAi, ...enLearn, ...enSettings };
export const am: Record<string, string> = { ...amBase, ...amMore, ...amFarm, ...amMarket, ...amAi, ...amLearn, ...amSettings };
