import { bumpRefresh } from "./refresh";

export function revalidatePath(_path?: string, _type?: string) {
  bumpRefresh();
}
