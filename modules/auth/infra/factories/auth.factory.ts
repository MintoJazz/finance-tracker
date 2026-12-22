import { IAuthRepository } from "@/modules/auth/application/interfaces/auth-repository.interface";
import { IPartyRepository } from "@/modules/auth/application/interfaces/party-repository.interface";
import { IPasswordHasher } from "@/modules/auth/application/interfaces/password-hasher.interface";
import { ISignupUnitOfWork } from "@/modules/auth/application/interfaces/signup-uow.interface";
import { GetProfileUseCase } from "@/modules/auth/application/use-cases/get-profile.use-case";
import { GetUserContextUseCase } from "@/modules/auth/application/use-cases/get-user-context.use-case";
import { listUserSpaces } from "@/features/list-user-spaces/factory";
import { LoginUseCase } from "@/modules/auth/application/use-cases/login.use-case";
import { SignupUseCase } from "@/modules/auth/application/use-cases/singup.use-case";
import { UpdateAvatarUseCase } from "@/modules/auth/application/use-cases/update-avatar.use-case";
import { authQueries, authRepository, comparePassword, hashPassword, partyQueries, partyRepository } from "@/domain/auth/infra/instances";
import { PrismaSignupUnitOfWork } from "../uow/prisma-signup.uow";
import { spaceQueries } from "@/domain/space/infra/instances";
import { attachmentRepository, fileStorage } from "@/domain/storage/infra/instances";

export class AuthFactory {
  private static readonly passwordHasher: IPasswordHasher = { hash: hashPassword, compare: comparePassword };
  private static readonly authRepository: IAuthRepository = { ...authQueries, ...authRepository };
  private static readonly partyRepository: IPartyRepository = { ...partyQueries, ...partyRepository };
  private static readonly signupUow: ISignupUnitOfWork = new PrismaSignupUnitOfWork();
  private static readonly attachmentRepository = attachmentRepository;
  private static readonly fileStorage = fileStorage;

  public static readonly makeGetProfile = () =>
    new GetProfileUseCase(this.partyRepository, this.fileStorage);

  public static readonly makeGetUserContext = () =>
    new GetUserContextUseCase(
      this.makeGetProfile(),
      { execute: ({ partyId }) => listUserSpaces(partyId) }
    );

  public static readonly makeLogIn = () =>
    new LoginUseCase(
      this.authRepository,
      this.passwordHasher,
      spaceQueries
    );

  public static readonly makeSignUp = () =>
    new SignupUseCase(
      this.authRepository,
      this.partyRepository,
      this.passwordHasher,
      this.signupUow
    );

  public static readonly makeUpdateAvatar = () =>
    new UpdateAvatarUseCase(
      this.partyRepository,
      this.attachmentRepository,
      this.fileStorage
    );
}