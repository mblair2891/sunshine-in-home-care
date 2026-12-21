import { prisma } from "./db";
import { getSettings } from "./settings-store";

export async function loadPublicExtras() {
  const stored = await getSettings();
  const [posts, stories, latestPost, latestStory] = await Promise.all([
    prisma.blogPost.findMany({ where: { published: true }, orderBy: { updatedAt: "desc" } }),
    prisma.caregiverStory.findMany({ where: { published: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
    prisma.blogPost.aggregate({ _max: { updatedAt: true } }),
    prisma.caregiverStory.aggregate({ _max: { updatedAt: true } }),
  ]);
  const settings = stored.settings;
  const data = {
    features: { ...settings.features, chatbot: settings.features.chatbot && settings.chatbot.enabled },
    pricing: settings.pricing,
    benefits: settings.benefits,
    referral: settings.referral,
    careersPage: settings.careers,
    chatbot: {
      enabled: settings.features.chatbot && settings.chatbot.enabled,
      greeting: settings.chatbot.greeting,
      handoffPhone: settings.chatbot.handoffPhone,
      handoffEmail: settings.chatbot.handoffEmail,
    },
    calendlyUrl: settings.integrations.calendlyUrl,
    analyticsId: settings.integrations.analyticsId,
    blogPosts: posts.map((post) => ({
      slug: post.slug,
      title: post.title,
      excerpt: post.excerpt,
      body: post.body,
      published: post.published,
    })),
    stories: stories.map((story) => ({
      title: story.title,
      summary: story.summary,
      body: story.body,
    })),
  };
  const version = [
    stored.updatedAt,
    latestPost._max.updatedAt?.toISOString() || "",
    latestStory._max.updatedAt?.toISOString() || "",
  ].join("|");
  return { data, version };
}
