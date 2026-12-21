import { TranslateIconSearchUseCase } from "../../application/use-cases/translate-icon-search.use-case";
import type { IIconTranslator } from "../../application/interfaces/icon-translator.interface";
import { GoogleIconTranslator } from "@/domain/categories/infra/translation/google-icon-translator";

export class CategoryFactory {
  private static readonly iconTranslator: IIconTranslator =
    new GoogleIconTranslator();
  /** Cache em memória do processo, compartilhado entre requisições. */
  private static readonly iconTranslationCache = new Map<string, string[]>();

  public static readonly makeTranslateIconSearchUseCase = () =>
    new TranslateIconSearchUseCase(
      this.iconTranslator,
      this.iconTranslationCache
    );
}
