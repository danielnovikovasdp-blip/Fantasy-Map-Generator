import { formatCultureSetCsv } from "@/model/society/culture-set-csv";
import { getCustomCultureSet, importCultureSet, listCustomCultureSets } from "@/model/society/custom-culture-sets";
import { toast } from "@/ui/toasts";
import { createFileInput, downloadFile } from "@/utils/file-utils";
import { t } from "@/utils/i18n";
import { ensureEl } from "@/utils/node-utils";
import { escapeHtml } from "@/utils/string-utils";

export function bindCultureCsv(onImport: () => void): void {
  let input: HTMLInputElement | undefined;
  ensureEl("importCultureCsv").addEventListener("click", () => {
    if (!input) {
      const picker = createFileInput(".csv,.txt,text/csv,text/plain");
      picker.id = "cultureCsvFile";
      picker.addEventListener("change", () => {
        const file = picker.files?.[0];
        picker.value = "";
        if (file) void importFile(file, onImport);
      });
      input = picker;
    }
    input.click();
  });

  ensureEl("exportCultureCsv").addEventListener("click", () => {
    const set = getCustomCultureSet(options.generation.cultures.set);
    if (set) downloadFile(formatCultureSetCsv(set), `${set.name}.csv`, "text/csv;charset=utf-8");
  });
}

export function syncCultureCsv(): void {
  const selector = document.querySelector<HTMLSelectElement>('[data-option="culturesSet"]')!;
  const sets = listCustomCultureSets();
  selector.querySelector("optgroup")?.remove();
  if (sets.length) {
    const group = document.createElement("optgroup");
    group.label = t("Imported culture sets");
    for (const set of sets) group.append(new Option(set.name, set.id));
    selector.append(group);
  }

  const id = options.generation.cultures.set;
  selector.value = Array.from(selector.options).some(option => option.value === id) ? id : "world";
  ensureEl<HTMLButtonElement>("exportCultureCsv").disabled = !getCustomCultureSet(id);
}

async function importFile(file: File, onImport: () => void): Promise<void> {
  try {
    if (file.size > 1024 * 1024) throw new Error(t("Culture CSV files must be at most 1 MB"));
    let data: string;
    try {
      data = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
    } catch {
      throw new Error(t("Cannot read the CSV file as UTF-8"));
    }
    const name = await importCultureSet(data, file.name);
    onImport();
    toast(t("Culture set imported — {{name}}", { name }), "success");
  } catch (error) {
    toast(escapeHtml(error instanceof Error ? error.message : t("Cannot import the culture set")), "error");
  }
}
