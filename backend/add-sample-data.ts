import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import bcrypt from 'bcryptjs';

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
  console.log('🚀 Adding sample data for me@gmail.com...\n');

  // Find or create the user
  let user = await prisma.user.findUnique({ where: { email: 'me@gmail.com' } });
  
  if (!user) {
    console.log('User not found, creating...');
    const hashedPassword = await bcrypt.hash('password123', 12);
    user = await prisma.user.create({
      data: {
        email: 'me@gmail.com',
        username: 'me_creator',
        name: 'Me Creator',
        password: hashedPassword,
        role: 'USER',
        followerCount: 15000,
        isVerified: true,
      },
    });
  }
  
  console.log('✅ User:', user.name, '| Followers:', user.followerCount);

  // Update user follower count if needed
  if (user.followerCount < 5000) {
    await prisma.user.update({
      where: { id: user.id },
      data: { followerCount: 15000, isVerified: true },
    });
    console.log('📈 Updated follower count to 15,000');
  }

  // Create businesses if not exist
  const hashedPassword = await bcrypt.hash('business123', 12);
  
  const businessData = [
    { companyName: 'TechGadgets BD', industry: 'Technology', logo: null },
    { companyName: 'FashionHub', industry: 'Fashion', logo: null },
    { companyName: 'FoodieDelights', industry: 'Food & Beverage', logo: null },
    { companyName: 'TravelBD', industry: 'Travel', logo: null },
    { companyName: 'BeautyGlow', industry: 'Beauty', logo: null },
  ];

  const businesses: any[] = [];
  
  for (const biz of businessData) {
    // Check if business exists
    let existing = await prisma.business.findFirst({ where: { companyName: biz.companyName } });
    
    if (!existing) {
      // Create user for business
      const bizEmail = biz.companyName.toLowerCase().replace(/\s/g, '') + '@business.com';
      let bizUser = await prisma.user.findUnique({ where: { email: bizEmail } });
      
      if (!bizUser) {
        bizUser = await prisma.user.create({
          data: {
            email: bizEmail,
            username: biz.companyName.toLowerCase().replace(/\s/g, '_'),
            name: biz.companyName + ' Team',
            password: hashedPassword,
            role: 'BUSINESS',
          },
        });
      }
      
      existing = await prisma.business.create({
        data: {
          userId: bizUser.id,
          companyName: biz.companyName,
          industry: biz.industry,
          description: `${biz.companyName} - Leading ${biz.industry} company in Bangladesh`,
          website: `https://${biz.companyName.toLowerCase().replace(/\s/g, '')}.com`,
          isVerified: true,
        },
      });
      console.log('🏢 Created business:', biz.companyName);
    }
    businesses.push(existing);
  }

  // Create campaigns for each business
  const campaignTemplates = [
    { 
      title: 'New Year Tech Sale 2026',
      description: 'Promote our latest gadgets and tech accessories for the New Year sale!',
      requirements: 'Show at least 2 products, mention discount code TECH2026',
      hashtags: ['TechGadgetsBD', 'NewYearSale', 'TechDeals'],
      platforms: ['INSTAGRAM', 'FACEBOOK', 'TIKTOK'],
      budget: 50000,
      paymentPerPost: 500,
      ratePerThousandFollowers: 0.80,
      ratePerLike: 0.002,
      ratePerComment: 0.02,
    },
    {
      title: 'Winter Fashion Collection',
      description: 'Showcase our stunning winter fashion collection - sweaters, jackets, and more!',
      requirements: 'Wear at least one item from our collection, tag our page',
      hashtags: ['FashionHub', 'WinterStyle', 'BDFashion'],
      platforms: ['INSTAGRAM', 'TIKTOK'],
      budget: 80000,
      paymentPerPost: 800,
      ratePerThousandFollowers: 1.00,
      ratePerLike: 0.003,
      ratePerComment: 0.03,
    },
    {
      title: 'Food Review Challenge',
      description: 'Visit our restaurant and create an honest food review video!',
      requirements: 'Order any main course + dessert, create 60-second review',
      hashtags: ['FoodieDelights', 'BDFood', 'FoodReview'],
      platforms: ['INSTAGRAM', 'YOUTUBE', 'TIKTOK'],
      budget: 40000,
      paymentPerPost: 600,
      ratePerThousandFollowers: 0.60,
      ratePerLike: 0.001,
      ratePerComment: 0.015,
    },
    {
      title: 'Cox\'s Bazar Travel Vlog',
      description: 'Create amazing travel content featuring our tour packages to Cox\'s Bazar!',
      requirements: 'Book through us, create at least 3 posts/stories during trip',
      hashtags: ['TravelBD', 'CoxsBazar', 'BangladeshTravel'],
      platforms: ['INSTAGRAM', 'YOUTUBE', 'FACEBOOK'],
      budget: 100000,
      paymentPerPost: 1500,
      ratePerThousandFollowers: 1.50,
      ratePerLike: 0.005,
      ratePerComment: 0.05,
    },
    {
      title: 'Skincare Routine Feature',
      description: 'Show your skincare routine using our organic beauty products!',
      requirements: 'Feature at least 3 products, show morning/evening routine',
      hashtags: ['BeautyGlow', 'Skincare', 'OrganicBeauty'],
      platforms: ['INSTAGRAM', 'TIKTOK'],
      budget: 60000,
      paymentPerPost: 700,
      ratePerThousandFollowers: 0.90,
      ratePerLike: 0.002,
      ratePerComment: 0.025,
    },
  ];

  const campaigns: any[] = [];
  
  for (let i = 0; i < businesses.length; i++) {
    const biz = businesses[i];
    const template = campaignTemplates[i];
    
    // Check if campaign exists
    let campaign = await prisma.campaign.findFirst({ 
      where: { 
        businessId: biz.id,
        title: template.title 
      } 
    });
    
    if (!campaign) {
      campaign = await prisma.campaign.create({
        data: {
          businessId: biz.id,
          userId: biz.userId,
          title: template.title,
          description: template.description,
          requirements: template.requirements,
          hashtags: template.hashtags,
          targetPlatforms: template.platforms as any,
          budget: template.budget,
          remainingBudget: template.budget,
          paymentPerPost: template.paymentPerPost,
          ratePerThousandFollowers: template.ratePerThousandFollowers,
          ratePerLike: template.ratePerLike,
          ratePerComment: template.ratePerComment,
          ratePerShare: 0.02,
          ratePerView: 0.0001,
          minFollowers: 2000,
          startDate: new Date(),
          endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
          status: 'ACTIVE',
          maxParticipants: 50,
        },
      });
      console.log('📢 Created campaign:', template.title);
    }
    campaigns.push(campaign);
  }

  // Create posts from the user for some campaigns
  console.log('\n📝 Creating posts for me@gmail.com...');
  
  const postData = [
    {
      campaignIndex: 0,
      platform: 'INSTAGRAM',
      postUrl: 'https://instagram.com/p/sample123',
      likes: 450,
      comments: 32,
      shares: 15,
      views: 5200,
      status: 'APPROVED',
      earnings: 85.50,
    },
    {
      campaignIndex: 1,
      platform: 'INSTAGRAM',
      postUrl: 'https://instagram.com/p/fashion456',
      likes: 620,
      comments: 45,
      shares: 28,
      views: 7800,
      status: 'APPROVED',
      earnings: 125.30,
    },
    {
      campaignIndex: 2,
      platform: 'TIKTOK',
      postUrl: 'https://tiktok.com/@me/video/food789',
      likes: 1250,
      comments: 89,
      shares: 156,
      views: 25000,
      status: 'PENDING',
      earnings: 0,
    },
    {
      campaignIndex: 3,
      platform: 'INSTAGRAM',
      postUrl: 'https://instagram.com/p/travel101',
      likes: 890,
      comments: 67,
      shares: 45,
      views: 12000,
      status: 'APPROVED',
      earnings: 210.75,
    },
    {
      campaignIndex: 4,
      platform: 'TIKTOK',
      postUrl: 'https://tiktok.com/@me/video/beauty202',
      likes: 380,
      comments: 28,
      shares: 12,
      views: 4500,
      status: 'REJECTED',
      rejectionReason: 'Missing required product showcase',
      earnings: 0,
    },
  ];

  let totalEarnings = 0;
  
  for (const post of postData) {
    const campaign = campaigns[post.campaignIndex];
    
    // Check if post already exists
    const existingPost = await prisma.post.findFirst({
      where: {
        userId: user.id,
        campaignId: campaign.id,
      },
    });
    
    if (!existingPost) {
      await prisma.post.create({
        data: {
          userId: user.id,
          campaignId: campaign.id,
          platform: post.platform as any,
          postUrl: post.postUrl,
          likes: post.likes,
          comments: post.comments,
          shares: post.shares,
          views: post.views,
          status: post.status as any,
          earnings: post.earnings,
          rejectionReason: post.rejectionReason,
          submittedAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000), // Random date in last 7 days
          reviewedAt: post.status !== 'PENDING' ? new Date() : null,
          verifiedAt: post.status === 'APPROVED' ? new Date() : null,
        },
      });
      console.log(`  ✅ Created post for "${campaign.title}" - Status: ${post.status}`);
      
      if (post.status === 'APPROVED') {
        totalEarnings += post.earnings;
        
        // Create earning record
        await prisma.earning.create({
          data: {
            userId: user.id,
            amount: post.earnings * 1.25, // Gross (before commission)
            fee: post.earnings * 0.25,
            netAmount: post.earnings,
            type: 'POST_PAYMENT',
            status: 'PROCESSED',
            description: `Payment for post in campaign: ${campaign.title}`,
          },
        });
      }
    }
  }

  // Update user's total earnings
  await prisma.user.update({
    where: { id: user.id },
    data: {
      totalEarnings: totalEarnings,
    },
  });

  console.log('\n🎉 Sample data added successfully!');
  console.log(`   Total posts: ${postData.length}`);
  console.log(`   Approved: ${postData.filter(p => p.status === 'APPROVED').length}`);
  console.log(`   Pending: ${postData.filter(p => p.status === 'PENDING').length}`);
  console.log(`   Rejected: ${postData.filter(p => p.status === 'REJECTED').length}`);
  console.log(`   Total Earnings: ৳${totalEarnings.toFixed(2)}`);
}

main()
  .then(async () => { 
    await prisma.$disconnect(); 
    // @ts-ignore
    await pool.end(); 
  })
  .catch((e) => { 
    console.error(e); 
    process.exit(1); 
  });
