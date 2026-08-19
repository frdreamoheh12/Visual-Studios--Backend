import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as DiscordStrategy } from "passport-discord";
import { env } from "./env";
import { User } from "../models/User";

/**
 * OAuth strategies are only registered when their credentials are present
 * in the environment. This lets the API boot cleanly in dev even before
 * Google/Discord apps have been created, while keeping secrets out of code.
 */
export function configurePassport() {
  if (env.google.clientId && env.google.clientSecret) {
    passport.use(
      new GoogleStrategy(
        {
          clientID: env.google.clientId,
          clientSecret: env.google.clientSecret,
          callbackURL: env.google.callbackUrl,
        },
        async (_accessToken, _refreshToken, profile, done) => {
          try {
            let user = await User.findOne({ googleId: profile.id });

            if (!user) {
              const email = profile.emails?.[0]?.value ?? `${profile.id}@google.oauth`;
              user = await User.findOne({ email });

              if (user) {
                user.googleId = profile.id;
                await user.save();
              } else {
                user = await User.create({
                  username: await generateUniqueUsername(profile.displayName || "creator"),
                  email,
                  googleId: profile.id,
                  avatarUrl: profile.photos?.[0]?.value,
                  emailVerified: true,
                });
              }
            }

            done(null, user);
          } catch (error) {
            done(error as Error);
          }
        }
      )
    );
  } else {
    console.warn("[oauth] Google OAuth disabled: GOOGLE_CLIENT_ID/SECRET not set.");
  }

  if (env.discord.clientId && env.discord.clientSecret) {
    passport.use(
      new DiscordStrategy(
        {
          clientID: env.discord.clientId,
          clientSecret: env.discord.clientSecret,
          callbackURL: env.discord.redirectUri,
          scope: ["identify", "email"],
        },
        async (_accessToken, _refreshToken, profile, done) => {
          try {
            let user = await User.findOne({ discordId: profile.id });

            if (!user) {
              const email = profile.email ?? `${profile.id}@discord.oauth`;
              user = await User.findOne({ email });

              if (user) {
                user.discordId = profile.id;
                await user.save();
              } else {
                const avatar = profile.avatar
                  ? `https://cdn.discordapp.com/avatars/${profile.id}/${profile.avatar}.png`
                  : undefined;

                user = await User.create({
                  username: await generateUniqueUsername(profile.username || "creator"),
                  email,
                  discordId: profile.id,
                  avatarUrl: avatar,
                  emailVerified: Boolean(profile.verified),
                });
              }
            }

            done(null, user);
          } catch (error) {
            done(error as Error);
          }
        }
      )
    );
  } else {
    console.warn("[oauth] Discord OAuth disabled: DISCORD_CLIENT_ID/SECRET not set.");
  }
}

async function generateUniqueUsername(base: string): Promise<string> {
  const cleaned = base.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 16) || "creator";
  let candidate = cleaned;
  let suffix = 0;

  // eslint-disable-next-line no-await-in-loop
  while (await User.exists({ username: candidate })) {
    suffix += 1;
    candidate = `${cleaned}${suffix}`;
  }

  return candidate;
}

export { passport };
