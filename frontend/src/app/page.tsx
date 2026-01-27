import Link from 'next/link';
import { 
  DollarSign, 
  Users, 
  TrendingUp, 
  CheckCircle,
  ArrowRight,
  Star,
  Zap,
  Shield,
  Instagram,
  Facebook,
  Twitter
} from 'lucide-react';

export default function Home() {
  return (
    <main className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link href="/" className="flex items-center gap-2">
              <img src="/logo.png" alt="Tag&Earn Logo" className="h-12 w-auto" />
            </Link>
            <div className="hidden md:flex items-center gap-8">
              <a href="#how-it-works" className="text-gray-600 hover:text-gray-900">How it Works</a>
              <a href="#features" className="text-gray-600 hover:text-gray-900">Features</a>
              <a href="#pricing" className="text-gray-600 hover:text-gray-900">For Business</a>
            </div>
            <div className="flex items-center gap-4">
              <Link href="/login" className="text-gray-600 hover:text-gray-900 font-medium">
                Log in
              </Link>
              <Link href="/register" className="btn btn-primary">
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 bg-primary-50 text-primary-700 px-4 py-2 rounded-full text-sm font-medium mb-6">
              <Zap className="w-4 h-4" />
              Join 50,000+ creators earning with their posts
            </div>
            <h1 className="text-5xl md:text-7xl font-bold text-gray-900 mb-6 leading-tight">
              Tag More,{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-500 to-secondary-500">
                Earn More!
              </span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
              Connect with brands, share content on your social media, and get paid for every engagement. 
              Start earning with just 2,000 followers!
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/register" className="btn btn-primary text-lg px-8 py-4">
                Start Earning Today
                <ArrowRight className="w-5 h-5" />
              </Link>
              <Link href="/register?type=business" className="btn btn-outline text-lg px-8 py-4">
                I'm a Business
              </Link>
            </div>
            <div className="flex items-center justify-center gap-8 mt-12 text-sm text-gray-500">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-primary-500" />
                Instant Payouts
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-primary-500" />
                No Hidden Fees
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-primary-500" />
                100% Verified Brands
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mt-20 max-w-4xl mx-auto">
            {[
              { value: '$2M+', label: 'Paid to Creators' },
              { value: '50K+', label: 'Active Users' },
              { value: '500+', label: 'Brand Partners' },
              { value: '4.9★', label: 'User Rating' },
            ].map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-gray-900">{stat.value}</div>
                <div className="text-gray-500">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              How Tag&Earn Works
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Three simple steps to start earning money from your social media presence
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: '01',
                icon: Users,
                title: 'Register & Verify',
                description: 'Sign up with your social media accounts. We verify your profile and follower count (minimum 2,000 followers).',
              },
              {
                step: '02',
                icon: Instagram,
                title: 'Post & Tag',
                description: 'Browse available campaigns, create engaging content, and post on your social media with the required hashtags.',
              },
              {
                step: '03',
                icon: DollarSign,
                title: 'Earn Instantly',
                description: 'Once your post is verified, get paid instantly to your account. Track engagement and earnings in real-time.',
              },
            ].map((item, index) => (
              <div key={index} className="relative">
                <div className="card hover:shadow-lg transition-shadow">
                  <div className="text-6xl font-bold text-gray-100 absolute top-4 right-4">
                    {item.step}
                  </div>
                  <div className="w-14 h-14 bg-primary-100 rounded-xl flex items-center justify-center mb-6">
                    <item.icon className="w-7 h-7 text-primary-600" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-3">{item.title}</h3>
                  <p className="text-gray-600">{item.description}</p>
                </div>
                {index < 2 && (
                  <div className="hidden md:block absolute top-1/2 -right-4 transform -translate-y-1/2">
                    <ArrowRight className="w-8 h-8 text-gray-300" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Why Choose Tag&Earn?
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              The most trusted platform for influencer marketing in Bangladesh
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: Zap,
                title: 'Instant Payouts',
                description: 'Get paid immediately after your post is approved. No waiting for monthly payments.',
              },
              {
                icon: Shield,
                title: 'Verified Brands',
                description: 'Work with 100% verified businesses. All campaigns are reviewed for authenticity.',
              },
              {
                icon: TrendingUp,
                title: 'Track Performance',
                description: 'Real-time analytics dashboard to track your earnings, engagement, and growth.',
              },
              {
                icon: Users,
                title: 'Low Entry Barrier',
                description: 'Start earning with just 2,000 followers. No need to be a celebrity influencer.',
              },
              {
                icon: DollarSign,
                title: 'Transparent Earnings',
                description: 'Know exactly what you earn per post. Only 20% platform fee on earnings.',
              },
              {
                icon: Star,
                title: 'Exclusive Campaigns',
                description: 'Access premium brand campaigns based on your performance and follower count.',
              },
            ].map((feature, index) => (
              <div key={index} className="card hover:shadow-lg transition-shadow">
                <div className="w-12 h-12 bg-gradient-to-br from-primary-100 to-secondary-100 rounded-xl flex items-center justify-center mb-4">
                  <feature.icon className="w-6 h-6 text-primary-600" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* For Business */}
      <section id="pricing" className="py-20 bg-gradient-to-br from-primary-600 to-secondary-600">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="text-white">
              <h2 className="text-3xl md:text-4xl font-bold mb-6">
                For Businesses & Brands
              </h2>
              <p className="text-xl text-primary-100 mb-8">
                Reach thousands of authentic micro-influencers at a fraction of traditional marketing costs.
              </p>
              <ul className="space-y-4 mb-8">
                {[
                  'Access to 5M+ micro-influencers',
                  'Automated engagement tracking',
                  'Pay only for verified posts',
                  'Real-time campaign analytics',
                  'Dedicated account manager',
                ].map((item, index) => (
                  <li key={index} className="flex items-center gap-3">
                    <CheckCircle className="w-5 h-5 text-primary-200" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <Link href="/register?type=business" className="btn bg-white text-primary-600 hover:bg-primary-50 text-lg px-8 py-4">
                Start a Campaign
                <ArrowRight className="w-5 h-5" />
              </Link>
            </div>
            <div className="bg-white rounded-2xl p-8 shadow-xl">
              <h3 className="text-2xl font-bold text-gray-900 mb-6">Pricing Plans</h3>
              <div className="space-y-4">
                {[
                  { name: 'Starter', price: 'Free', features: ['5 campaigns/month', 'Basic analytics', 'Email support'], tier: 'FREE' },
                  { name: 'Professional', price: '$99/mo', features: ['Unlimited campaigns', 'Advanced analytics', 'Priority support', 'Custom hashtags'], tier: 'PROFESSIONAL' },
                  { name: 'Enterprise', price: 'Custom', features: ['Everything in Pro', 'Dedicated manager', 'API access', 'White-label options'], tier: 'ENTERPRISE' },
                ].map((plan, index) => (
                  <Link 
                    key={index} 
                    href={`/register?type=business&plan=${plan.tier}`}
                    className={`block p-4 rounded-xl border-2 transition-all hover:shadow-md cursor-pointer ${index === 1 ? 'border-primary-500 bg-primary-50 hover:bg-primary-100' : 'border-gray-200 hover:border-primary-300'}`}
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <h4 className="font-bold text-gray-900">{plan.name}</h4>
                        <p className="text-sm text-gray-500">{plan.features[0]}</p>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold text-gray-900">{plan.price}</div>
                        {index === 1 && <span className="badge badge-success">Popular</span>}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6">
            Ready to Start Earning?
          </h2>
          <p className="text-xl text-gray-600 mb-8">
            Join thousands of creators who are already earning money through their social media posts.
          </p>
          <Link href="/register" className="btn btn-primary text-lg px-8 py-4">
            Create Free Account
            <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-12">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-xl flex items-center justify-center">
                  <span className="text-white font-bold text-lg">#</span>
                </div>
                <span className="font-bold text-xl text-white">Tag&Earn</span>
              </div>
              <p className="text-sm">
                The leading influencer marketing platform connecting brands with authentic content creators.
              </p>
            </div>
            <div>
              <h4 className="font-bold text-white mb-4">Platform</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-white">How it Works</a></li>
                <li><a href="#" className="hover:text-white">For Creators</a></li>
                <li><a href="#" className="hover:text-white">For Business</a></li>
                <li><a href="#" className="hover:text-white">Pricing</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold text-white mb-4">Support</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-white">Help Center</a></li>
                <li><a href="#" className="hover:text-white">Contact Us</a></li>
                <li><a href="#" className="hover:text-white">FAQ</a></li>
                <li><a href="#" className="hover:text-white">Community</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold text-white mb-4">Legal</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-white">Privacy Policy</a></li>
                <li><a href="#" className="hover:text-white">Terms of Service</a></li>
                <li><a href="#" className="hover:text-white">Cookie Policy</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-12 pt-8 flex flex-col md:flex-row justify-between items-center">
            <p className="text-sm">© 2024 Tag&Earn. All rights reserved.</p>
            <div className="flex gap-4 mt-4 md:mt-0">
              <a href="#" className="hover:text-white"><Instagram className="w-5 h-5" /></a>
              <a href="#" className="hover:text-white"><Facebook className="w-5 h-5" /></a>
              <a href="#" className="hover:text-white"><Twitter className="w-5 h-5" /></a>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}


