import { IsEmail, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

export class RegisterDto {
  @IsString() @MinLength(1) name: string;
  @IsEmail() email: string;
  @IsString() @MinLength(6) password: string;
  @IsOptional() @IsInt() @Min(1) @Max(4) grade?: number;
  @IsOptional() @IsString() @MaxLength(32) referralCode?: string;
}

export class LoginDto {
  @IsEmail() email: string;
  @IsString() password: string;
}
