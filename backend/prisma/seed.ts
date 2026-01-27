import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import bcrypt from 'bcryptjs';

// Parse the connection string
const connectionString = process.env.DATABASE_URL!;
const url = new URL(connectionString);
const pool = new pg.Pool({
  host: url.hostname,
  port: parseInt(url.port) || 5432,
  database: url.pathname.slice(1),
  user: url.username,
  password: decodeURIComponent(url.password),
  ssl: { rejectUnauthorized: false },
});

const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 Seeding database...\n');

  // Hash password for all users
  const hashedPassword = await bcrypt.hash('password123', 12);

  // ==================== CREATE BUSINESSES ====================
  console.log('📦 Creating businesses...');

  const businesses = [
    {
      email: 'grameenphone@business.com',
      name: 'Grameenphone Marketing',
      username: 'grameenphone',
      company: 'Grameenphone',
      companyName: 'Grameenphone Ltd.',
      industry: 'Telecommunications',
      description: 'Bangladesh\'s leading telecom operator',
      website: 'https://grameenphone.com',
    },
    {
      email: 'daraz@business.com',
      name: 'Daraz Bangladesh',
      username: 'daraz_bd',
      company: 'Daraz',
      companyName: 'Daraz Bangladesh Ltd.',
      industry: 'E-commerce',
      description: 'Bangladesh\'s largest online marketplace',
      website: 'https://daraz.com.bd',
    },
    {
      email: 'foodpanda@business.com',
      name: 'Foodpanda BD',
      username: 'foodpanda_bd',
      company: 'Foodpanda',
      companyName: 'Foodpanda Bangladesh',
      industry: 'Food & Beverage',
      description: 'Online food delivery platform',
      website: 'https://foodpanda.com.bd',
    },
    {
      email: 'bkash@business.com',
      name: 'bKash Limited',
      username: 'bkash_official',
      company: 'bKash',
      companyName: 'bKash Limited',
      industry: 'Finance',
      description: 'Mobile financial services',
      website: 'https://bkash.com',
    },
    {
      email: 'walton@business.com',
      name: 'Walton Hi-Tech',
      username: 'walton_bd',
      company: 'Walton',
      companyName: 'Walton Hi-Tech Industries',
      industry: 'Technology',
      description: 'Electronics and appliances manufacturer',
      website: 'https://waltonbd.com',
    },
  ];

  for (const biz of businesses) {
    const existingUser = await prisma.user.findUnique({ where: { email: biz.email } });
    if (existingUser) {
      console.log(`  ⏭️  ${biz.companyName} already exists`);
      continue;
    }

    const user = await prisma.user.create({
      data: {
        email: biz.email,
        password: hashedPassword,
        name: biz.name,
        username: biz.username,
        company: biz.company,
        role: 'BUSINESS',
        isVerified: true,
        isEmailVerified: true,
        availableBalance: 50000, // ৳50,000 starting balance
        business: {
          create: {
            companyName: biz.companyName,
            industry: biz.industry,
            description: biz.description,
            website: biz.website,
            subscriptionTier: 'PROFESSIONAL',
            isVerified: true,
            totalSpent: Math.floor(Math.random() * 100000),
          },
        },
      },
      include: { business: true },
    });
    console.log(`  ✅ Created business: ${biz.companyName}`);
  }

  // ==================== CREATE CREATORS/INFLUENCERS ====================
  console.log('\n👥 Creating creators...');

  const creators = [
    { name: 'Sakib Al Hasan', username: 'sakib75', followers: 15000000, platform: 'INSTAGRAM', handle: '@sakib75' },
    { name: 'Taskin Ahmed', username: 'taskin_ahmed', followers: 500000, platform: 'INSTAGRAM', handle: '@taskin_ahmed' },
    { name: 'Nusrat Jahan', username: 'nusratjahan', followers: 2500000, platform: 'INSTAGRAM', handle: '@nusratjahan' },
    { name: 'Tahsan Rahman', username: 'tahaboron', followers: 1800000, platform: 'INSTAGRAM', handle: '@tahaboron' },
    { name: 'Peya Bipasha', username: 'peyabipasha', followers: 900000, platform: 'INSTAGRAM', handle: '@peyabipasha' },
    { name: 'Afran Nisho', username: 'afran_nisho', followers: 750000, platform: 'INSTAGRAM', handle: '@afran_nisho' },
    { name: 'Mehazabien Chowdhury', username: 'mehazabien', followers: 3200000, platform: 'INSTAGRAM', handle: '@mehazabien' },
    { name: 'Tanjin Tisha', username: 'tanjintisha', followers: 1200000, platform: 'INSTAGRAM', handle: '@tanjintisha' },
    { name: 'Salman Muqtadir', username: 'salmanmuqtadir', followers: 2100000, platform: 'TIKTOK', handle: '@salmanmuqtadir' },
    { name: 'Naila Nayem', username: 'nailanayem', followers: 1500000, platform: 'INSTAGRAM', handle: '@nailanayem' },
    { name: 'Apu Biswas', username: 'apubiswas', followers: 800000, platform: 'INSTAGRAM', handle: '@apubiswas' },
    { name: 'Pritom Hasan', username: 'pritomhasan', followers: 650000, platform: 'INSTAGRAM', handle: '@pritomhasan' },
    { name: 'Sabila Nur', username: 'sabilanur', followers: 2800000, platform: 'INSTAGRAM', handle: '@sabilanur' },
    { name: 'Ziaul Faruq Apurba', username: 'apaboron', followers: 1100000, platform: 'INSTAGRAM', handle: '@apaboron' },
    { name: 'Mithila', username: 'mithila_official', followers: 950000, platform: 'INSTAGRAM', handle: '@mithila' },
    // Micro-influencers (2K-50K followers)
    { name: 'Rahim Khan', username: 'rahim_lifestyle', followers: 15000, platform: 'INSTAGRAM', handle: '@rahim_lifestyle' },
    { name: 'Fatima Begum', username: 'fatima_foodie', followers: 8500, platform: 'INSTAGRAM', handle: '@fatima_foodie' },
    { name: 'Karim Ahmed', username: 'karim_tech', followers: 25000, platform: 'TIKTOK', handle: '@karim_tech' },
    { name: 'Sumaiya Islam', username: 'sumaiya_fashion', followers: 42000, platform: 'INSTAGRAM', handle: '@sumaiya_fashion' },
    { name: 'Tanvir Hossain', username: 'tanvir_travel', followers: 18000, platform: 'INSTAGRAM', handle: '@tanvir_travel' },
  ];

  for (const creator of creators) {
    const email = `${creator.username}@creator.com`;
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      console.log(`  ⏭️  ${creator.name} already exists`);
      continue;
    }

    await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name: creator.name,
        username: creator.username,
        role: 'USER',
        isVerified: creator.followers > 100000,
        isEmailVerified: true,
        followerCount: creator.followers,
        instagramHandle: creator.handle,
        engagementRate: Math.random() * 5 + 2, // 2-7%
        creatorLevel: creator.followers > 1000000 ? 'DIAMOND' : creator.followers > 500000 ? 'PLATINUM' : creator.followers > 100000 ? 'GOLD' : creator.followers > 50000 ? 'SILVER' : 'BRONZE',
        totalEarnings: Math.floor(Math.random() * 50000),
        availableBalance: Math.floor(Math.random() * 10000),
        totalCampaigns: Math.floor(Math.random() * 20),
        completionRate: Math.random() * 20 + 80, // 80-100%
        socialLinks: {
          create: {
            platform: creator.platform as any,
            url: `https://instagram.com/${creator.username}`,
            username: creator.username,
            followers: creator.followers,
            engagementRate: Math.random() * 5 + 2,
            isVerified: creator.followers > 100000,
          },
        },
      },
    });
    console.log(`  ✅ Created creator: ${creator.name} (${creator.followers.toLocaleString()} followers)`);
  }

  // ==================== CREATE CAMPAIGNS ====================
  console.log('\n🎯 Creating campaigns...');

  const businessUsers = await prisma.user.findMany({
    where: { role: 'BUSINESS' },
    include: { business: true },
  });

  const campaigns = [
    {
      title: 'Grameenphone 5G Launch Campaign',
      description: 'Promote the launch of 5G services in Bangladesh. Share your excitement about faster internet!',
      requirements: 'Post a photo/reel using your phone with #GP5G hashtag. Show how fast internet changes your life.',
      hashtags: ['GP5G', 'GrameenphoneBD', 'FastestNetwork'],
      budget: 100000,
      paymentPerPost: 500,
      minFollowers: 5000,
      platforms: ['INSTAGRAM', 'FACEBOOK'],
      contentTypes: ['POST', 'REEL', 'STORY'],
    },
    {
      title: 'Daraz 11.11 Sale Promotion',
      description: 'Create buzz for the biggest sale of the year! Share your wishlist and shopping excitement.',
      requirements: 'Post about your favorite Daraz products or unboxing. Use #Daraz1111 hashtag.',
      hashtags: ['Daraz1111', 'DarazBD', 'BiggestSale'],
      budget: 200000,
      paymentPerPost: 300,
      minFollowers: 2000,
      platforms: ['INSTAGRAM', 'TIKTOK', 'FACEBOOK'],
      contentTypes: ['POST', 'REEL', 'VIDEO'],
    },
    {
      title: 'Foodpanda Eid Special Menu',
      description: 'Promote special Eid menu items from top restaurants. Share your food experiences!',
      requirements: 'Order from Foodpanda, take aesthetic food photos, share with #FoodpandaEid',
      hashtags: ['FoodpandaEid', 'FoodpandaBD', 'EidFood'],
      budget: 80000,
      paymentPerPost: 400,
      minFollowers: 3000,
      platforms: ['INSTAGRAM'],
      contentTypes: ['POST', 'STORY', 'REEL'],
    },
    {
      title: 'bKash Cashback Campaign',
      description: 'Spread awareness about bKash cashback offers. Show how easy mobile payments are!',
      requirements: 'Create content showing bKash payment experience. Use #bKashCashback',
      hashtags: ['bKashCashback', 'bKashBD', 'MobilePayment'],
      budget: 150000,
      paymentPerPost: 350,
      minFollowers: 2000,
      platforms: ['INSTAGRAM', 'FACEBOOK', 'TIKTOK'],
      contentTypes: ['POST', 'REEL', 'VIDEO'],
    },
    {
      title: 'Walton Smartphone Review',
      description: 'Review the new Walton Primo smartphone. Share honest opinions about local brand!',
      requirements: 'Create a review video/post about Walton Primo features. Use #WaltonPrimo',
      hashtags: ['WaltonPrimo', 'WaltonBD', 'MadeInBangladesh'],
      budget: 120000,
      paymentPerPost: 600,
      minFollowers: 10000,
      platforms: ['YOUTUBE', 'INSTAGRAM', 'TIKTOK'],
      contentTypes: ['VIDEO', 'REEL', 'POST'],
    },
  ];

  for (let i = 0; i < campaigns.length; i++) {
    const campaign = campaigns[i];
    const business = businessUsers[i % businessUsers.length];
    
    if (!business.business) continue;

    const existingCampaign = await prisma.campaign.findFirst({
      where: { title: campaign.title },
    });
    if (existingCampaign) {
      console.log(`  ⏭️  Campaign "${campaign.title}" already exists`);
      continue;
    }

    await prisma.campaign.create({
      data: {
        businessId: business.business.id,
        userId: business.id,
        title: campaign.title,
        description: campaign.description,
        requirements: campaign.requirements,
        hashtags: campaign.hashtags,
        budget: campaign.budget,
        remainingBudget: campaign.budget,
        paymentPerPost: campaign.paymentPerPost,
        minFollowers: campaign.minFollowers,
        maxParticipants: Math.floor(campaign.budget / campaign.paymentPerPost),
        targetPlatforms: campaign.platforms as any,
        contentTypes: campaign.contentTypes as any,
        campaignType: 'BRAND_AWARENESS',
        startDate: new Date(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
        status: 'ACTIVE',
        isFeatured: i < 2, // First 2 are featured
      },
    });
    console.log(`  ✅ Created campaign: ${campaign.title}`);
  }

  // ==================== ADD SAMPLE PARTICIPATIONS ====================
  console.log('\n🤝 Adding campaign participations...');

  const allCampaigns = await prisma.campaign.findMany({ where: { status: 'ACTIVE' } });
  const allCreators = await prisma.user.findMany({ where: { role: 'USER' } });

  for (const campaign of allCampaigns) {
    // Add 3-5 random creators to each campaign
    const shuffled = allCreators.sort(() => 0.5 - Math.random());
    const selected = shuffled.slice(0, Math.floor(Math.random() * 3) + 3);

    for (const creator of selected) {
      const existing = await prisma.campaignParticipation.findUnique({
        where: { campaignId_userId: { campaignId: campaign.id, userId: creator.id } },
      });
      if (existing) continue;

      const statuses = ['APPLIED', 'APPROVED', 'ACTIVE', 'SUBMITTED', 'COMPLETED'];
      const status = statuses[Math.floor(Math.random() * statuses.length)] as any;

      await prisma.campaignParticipation.create({
        data: {
          campaignId: campaign.id,
          userId: creator.id,
          status,
          approvedAt: status !== 'APPLIED' ? new Date() : null,
        },
      });
    }
    console.log(`  ✅ Added participants to: ${campaign.title}`);
  }

  console.log('\n✨ Seeding complete!\n');
  console.log('📊 Summary:');
  console.log(`   - ${businesses.length} businesses`);
  console.log(`   - ${creators.length} creators`);
  console.log(`   - ${campaigns.length} campaigns`);
  console.log('\n🔑 Login credentials:');
  console.log('   Email: grameenphone@business.com (Business)');
  console.log('   Email: sakib75@creator.com (Creator)');
  console.log('   Password: password123');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    // @ts-ignore - pool.end() exists on pg.Pool
    await pool.end();
  });
