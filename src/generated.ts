// Generated from the FetchFox bot catalog by scripts/generate.mjs.
import type { Bot, InputMethods } from './bot.js';
import type { BotInput } from './build.js';

type MethodBot<T,M> = Bot<T,BotInput<M>> & InputMethods<T,M>;
export const aliases: Record<string, string> = {
  "amazonProducts": "amazon-products",
  "githubRepos": "github-repos",
  "githubTrending": "github-trending",
  "bbcWorld": "bbc-world",
  "indeedJobs": "indeed-jobs",
  "greenhouseJobs": "greenhouse-jobs",
  "pythonJobs": "python-jobs",
  "zillowHomes": "zillow-homes",
  "realtorHomes": "realtor-homes",
  "apartments": "apartments",
  "reddit": "reddit",
  "stackOverflow": "stack-overflow",
  "devArticles": "dev-articles",
  "lonelyPlanet": "lonely-planet",
  "yosemiteCamping": "yosemite-camping",
  "tourradarTrips": "tourradar-trips",
  "techcrunchNews": "techcrunch-news",
  "pokemonStats": "pokemon-stats",
  "techBooks": "tech-books",
  "shopifyProducts": "shopify-products",
  "yCombinatorJobs": "y-combinator-jobs",
  "nasaNews": "nasa-news",
  "airbnbStays": "airbnb-stays",
  "aliexpressProducts": "aliexpress-products",
  "appStoreReviews": "app-store-reviews",
  "arxivPapers": "arxiv-papers",
  "ashbyJobs": "ashby-jobs",
  "bookingHotels": "booking-hotels",
  "craigslistListings": "craigslist-listings",
  "espnScores": "espn-scores",
  "etsyProducts": "etsy-products",
  "facebookPosts": "facebook-posts",
  "googleMaps": "google-maps",
  "googleNews": "google-news",
  "googlePlayReviews": "google-play-reviews",
  "googleSearch": "google-search",
  "hackerNews": "hacker-news",
  "instagramProfiles": "instagram-profiles",
  "leverJobs": "lever-jobs",
  "linkedinJobs": "linkedin-jobs",
  "remoteJobs": "remote-jobs",
  "secFilings": "sec-filings",
  "spotifyTracks": "spotify-tracks",
  "stepstoneJobs": "stepstone-jobs",
  "telegramPosts": "telegram-posts",
  "tiktokVideos": "tiktok-videos",
  "tripadvisorReviews": "tripadvisor-reviews",
  "xTwitter": "x-twitter",
  "yahooFinance": "yahoo-finance",
  "youtubeVideos": "youtube-videos",
  "redditSubreddits": "reddit-subreddits",
  "xTwitterUsers": "x-twitter-users",
  "xTwitterTrends": "x-twitter-trends",
  "xTwitterTrendLocations": "x-twitter-trend-locations",
  "x-posts": "x-twitter",
  "xPosts": "x-twitter",
  "reddit-posts": "reddit",
  "redditPosts": "reddit"
};

export type OfficialBots = {
  /**
   * Amazon search products with ASIN, price, stars and reviews
   * @see https://fetchfox.ai/bots/fox/amazon-products
   * @example await client.fox.amazonProducts.extract({ urls: ["https://www.amazon.com/s?k=laptop"], limit: 5 })
   */
  amazonProducts: MethodBot<{ "asin": string; "title": string; "url": string; "price": number | null; "currency": string | null; "stars": number | null; "reviewsCount": number | null; "thumbnailImage": string | null }, { urls: string[]; "search": { "searchQueries": Array<string> } }>;
  "amazon-products": OfficialBots["amazonProducts"];
  /**
   * GitHub repositories with URLs, stars, forks, open issues and activity
   * @see https://fetchfox.ai/bots/fox/github-repos
   * @example await client.fox.githubRepos.extract({ urls: ["https://github.com/facebook/react"], limit: 5 })
   */
  githubRepos: MethodBot<{ "name": string; "owner": string; "description": string | null; "stars": number; "forks": number; "language": string | null; "license": string | null; "updatedAt": string; "fullName": string; "url": string; "openIssues": number; "defaultBranch": string; "createdAt": string; "isFork": boolean; "archived": boolean }, { urls: string[]; "trending": { "startDate": string; "endDate": string }; "repositories": { "names": Array<string> }; "search": { "keyword": string; "language"?: string; "minStars"?: number; "minForks"?: number; "sort"?: "stars" | "forks" | "updated" }; "user": { "username": string } }>;
  "github-repos": OfficialBots["githubRepos"];
  /**
   * GitHub Trending repositories with stars, forks and period gains
   * @see https://fetchfox.ai/bots/fox/github-trending
   * @example await client.fox.githubTrending.extract({ urls: ["https://github.com/trending"], limit: 5 })
   */
  githubTrending: MethodBot<{ "owner": string; "name": string; "fullName": string; "url": string; "description": string | null; "language": string | null; "stars": number; "forks": number; "starsToday": number }, { urls: string[]; "trending": { "language": string; "since": string } }>;
  "github-trending": OfficialBots["githubTrending"];
  /**
   * BBC News headlines, article links, sections and summaries
   * @see https://fetchfox.ai/bots/fox/bbc-world
   * @example await client.fox.bbcWorld.extract({ urls: ["https://www.bbc.com/news/world"], limit: 5 })
   */
  bbcWorld: MethodBot<{ "id": string; "title": string; "url": string; "section": string | null; "summary": string | null }, { urls: string[]; "section": { "query": string } }>;
  "bbc-world": OfficialBots["bbcWorld"];
  /**
   * Indeed job search with employer, location and posting links
   * @see https://fetchfox.ai/bots/fox/indeed-jobs
   * @example await client.fox.indeedJobs.extract({ urls: ["https://www.indeed.com/jobs?q=data+analyst&l=Chicago%2C+IL"], limit: 5 })
   */
  indeedJobs: MethodBot<{ "key": string; "title": string; "employer": string; "location": string; "jobUrl": string; "briefDescription": string | null }, { urls: string[]; "search": { "title": string; "location": string } }>;
  "indeed-jobs": OfficialBots["indeedJobs"];
  /**
   * Greenhouse company job boards with positions, locations and departments
   * @see https://fetchfox.ai/bots/fox/greenhouse-jobs
   * @example await client.fox.greenhouseJobs.extract({ urls: ["https://job-boards.greenhouse.io/airbnb"], limit: 5 })
   */
  greenhouseJobs: MethodBot<{ "job_id": string; "company": string; "title": string; "location": string; "department": string | null; "url": string }, { urls: string[]; "board": { "company": string } }>;
  "greenhouse-jobs": OfficialBots["greenhouseJobs"];
  /**
   * Python jobs titles, companies, locations, and URLs
   * @see https://fetchfox.ai/bots/fox/python-jobs
   * @example await client.fox.pythonJobs.extract({ urls: ["https://www.python.org/jobs/"], limit: 5 })
   */
  pythonJobs: MethodBot<{ "jobTitle": string; "company": string; "location": string; "jobUrl": string }, { urls: string[] }>;
  "python-jobs": OfficialBots["pythonJobs"];
  /**
   * Zillow homes with price, address, beds, baths and living area
   * @see https://fetchfox.ai/bots/fox/zillow-homes
   * @example await client.fox.zillowHomes.extract({ urls: ["https://www.zillow.com/austin-tx/"], limit: 5 })
   */
  zillowHomes: MethodBot<{ "zpid": string; "listingPrice": number | null; "listingAddress": string; "bedrooms": number | null; "bathrooms": number | null; "livingArea": number | null; "propertyUrl": string }, { urls: string[]; "search": { "searchUrls": Array<string> } }>;
  "zillow-homes": OfficialBots["zillowHomes"];
  /**
   * Realtor.com homes with list prices, beds, baths and square footage
   * @see https://fetchfox.ai/bots/fox/realtor-homes
   * @example await client.fox.realtorHomes.extract({ urls: ["https://www.realtor.com/realestateandhomes-search/Austin_TX"], limit: 5 })
   */
  realtorHomes: MethodBot<{ "property_id": string; "address_line": string; "address_city": string | null; "list_price": number | null; "beds": number | null; "baths": number | null; "sqft": number | null; "href": string }, { urls: string[]; "search": { "startUrls": Array<string> } }>;
  "realtor-homes": OfficialBots["realtorHomes"];
  /**
   * Apartments.com properties with addresses, rents and bedroom ranges
   * @see https://fetchfox.ai/bots/fox/apartments
   * @example await client.fox.apartments.extract({ urls: ["https://www.apartments.com/austin-tx/"], limit: 5 })
   */
  apartments: MethodBot<{ "propertyName": string; "fullAddress": string; "rent": string | null; "beds": string | null; "url": string }, { urls: string[]; "search": { "search": string } }>;
  /**
   * Reddit posts from public subreddits and individual post URLs, with authors, scores and comment counts
   * @see https://fetchfox.ai/bots/fox/reddit
   * @example await client.fox.reddit.extract({ urls: ["https://www.reddit.com/r/pics/"], limit: 5 })
   */
  reddit: MethodBot<{ "id": string; "title": string; "text": string; "author": string | null; "subreddit": string; "score": number | null; "numComments": number | null; "createdAt": string | null; "permalink": string; "nsfw": boolean | null }, { urls: string[]; "subreddit": { "subreddit": string; "sort"?: "hot" | "new" | "top" | "rising" | "controversial"; "time"?: "hour" | "day" | "week" | "month" | "year" | "all" }; "post": { "id": string } }>;
  /**
   * Stack Overflow questions with votes, answers, views and links
   * @see https://fetchfox.ai/bots/fox/stack-overflow
   * @example await client.fox.stackOverflow.extract({ urls: ["https://stackoverflow.com/questions"], limit: 5 })
   */
  stackOverflow: MethodBot<{ "question_id": number; "title": string; "link": string; "view_count": number | null; "answer_count": number; "score": number }, { urls: string[]; "questions": { "tagged": string; "sort": string } }>;
  "stack-overflow": OfficialBots["stackOverflow"];
  /**
   * DEV.to top articles titles, authors, and article URLs
   * @see https://fetchfox.ai/bots/fox/dev-articles
   * @example await client.fox.devArticles.extract({ urls: ["https://dev.to/top/week"], limit: 5 })
   */
  devArticles: MethodBot<{ "title": string; "author": string; "articleUrl": string }, { urls: string[] }>;
  "dev-articles": OfficialBots["devArticles"];
  /**
   * Lonely Planet attractions names and URLs
   * @see https://fetchfox.ai/bots/fox/lonely-planet
   * @example await client.fox.lonelyPlanet.extract({ urls: ["https://www.lonelyplanet.com/france/paris/attractions"], limit: 5 })
   */
  lonelyPlanet: MethodBot<{ "attractionName": string; "url": string }, { urls: string[] }>;
  "lonely-planet": OfficialBots["lonelyPlanet"];
  /**
   * Yosemite campgrounds names, seasons, elevations, and nightly fees
   * @see https://fetchfox.ai/bots/fox/yosemite-camping
   * @example await client.fox.yosemiteCamping.extract({ urls: ["https://www.nps.gov/yose/planyourvisit/campgrounds.htm"], limit: 5 })
   */
  yosemiteCamping: MethodBot<{ "campgroundName": string; "openingSeason": string; "elevation": string; "nightlyFee": string }, { urls: string[] }>;
  "yosemite-camping": OfficialBots["yosemiteCamping"];
  /**
   * TourRadar tours names, prices, and URLs
   * @see https://fetchfox.ai/bots/fox/tourradar-trips
   * @example await client.fox.tourradarTrips.extract({ urls: ["https://www.tourradar.com/d/france"], limit: 5 })
   */
  tourradarTrips: MethodBot<{ "tourName": string; "price": string; "tourUrl": string }, { urls: string[] }>;
  "tourradar-trips": OfficialBots["tourradarTrips"];
  /**
   * TechCrunch feed articles with authors, links and publication dates
   * @see https://fetchfox.ai/bots/fox/techcrunch-news
   * @example await client.fox.techcrunchNews.extract({ urls: ["https://techcrunch.com/feed/"], limit: 5 })
   */
  techcrunchNews: MethodBot<{ "itemTitle": string; "link": string; "author": string | null; "pubDate": string }, { urls: string[]; "feeds": { "feedUrls": Array<string> } }>;
  "techcrunch-news": OfficialBots["techcrunchNews"];
  /**
   * Pokémon species names, numbers, and base stats
   * @see https://fetchfox.ai/bots/fox/pokemon-stats
   * @example await client.fox.pokemonStats.extract({ urls: ["https://pokemondb.net/pokedex/all"], limit: 5 })
   */
  pokemonStats: MethodBot<{ "speciesNumber": number; "name": string; "baseStats": { "total": number; "hp": number; "attack": number; "defense": number; "specialAttack": number; "specialDefense": number; "speed": number } }, { urls: string[] }>;
  "pokemon-stats": OfficialBots["pokemonStats"];
  /**
   * O'Reilly Radar articles titles, authors, and URLs
   * @see https://fetchfox.ai/bots/fox/tech-books
   * @example await client.fox.techBooks.extract({ urls: ["https://www.oreilly.com/radar/"], limit: 5 })
   */
  techBooks: MethodBot<{ "title": string; "author": string; "url": string }, { urls: string[] }>;
  "tech-books": OfficialBots["techBooks"];
  /**
   * Shopify products with complete public variants, SKUs, prices, images, options and availability
   * @see https://fetchfox.ai/bots/fox/shopify-products
   * @example await client.fox.shopifyProducts.extract({ urls: ["https://www.allbirds.com/products.json?limit=20"], limit: 5 })
   */
  shopifyProducts: MethodBot<{ "title": string; "vendor": string; "productType": string | null; "priceMin": number; "priceMax": number; "available": boolean; "url": string; "featuredImage": string | null; "id": number | string; "handle": string; "body_html"?: string | null; "product_type"?: string | null; "created_at"?: string | null; "updated_at"?: string | null; "published_at"?: string | null; "tags"?: string | Array<string> | null; "variants": Array<{ "id": number | string; "product_id"?: number | string; "title"?: string | null; "sku"?: string | null; "barcode"?: string | null; "price"?: string | number | null; "compare_at_price"?: string | number | null; "available"?: boolean | null; "position"?: number | null; "option1"?: string | null; "option2"?: string | null; "option3"?: string | null; "requires_shipping"?: boolean | null; "taxable"?: boolean | null; "grams"?: number | null; "weight"?: number | null; "weight_unit"?: string | null; "inventory_quantity"?: number | null; "inventory_policy"?: string | null; "featured_image"?: { "id"?: number | string; "src"?: string; "alt"?: string | null; "position"?: number; "width"?: number | null; "height"?: number | null; "product_id"?: number | string; "variant_ids"?: Array<number | string>; "created_at"?: string | null; "updated_at"?: string | null } | null; "created_at"?: string | null; "updated_at"?: string | null; "url": string }>; "images": Array<{ "id"?: number | string; "src"?: string; "alt"?: string | null; "position"?: number; "width"?: number | null; "height"?: number | null; "product_id"?: number | string; "variant_ids"?: Array<number | string>; "created_at"?: string | null; "updated_at"?: string | null }>; "options": Array<{ "name"?: string; "position"?: number; "values"?: Array<string> }> }, { urls: string[]; "stores": { "domains": Array<string> } }>;
  "shopify-products": OfficialBots["shopifyProducts"];
  /**
   * Y Combinator startup jobs with locations and salary ranges
   * @see https://fetchfox.ai/bots/fox/y-combinator-jobs
   * @example await client.fox.yCombinatorJobs.extract({ urls: ["https://www.ycombinator.com/jobs"], limit: 5 })
   */
  yCombinatorJobs: MethodBot<{ "title": string; "companyName": string; "location": string | null; "salaryRange": string | null; "url": string }, { urls: string[]; "search": { "query": string } }>;
  "y-combinator-jobs": OfficialBots["yCombinatorJobs"];
  /**
   * NASA news articles titles and article URLs
   * @see https://fetchfox.ai/bots/fox/nasa-news
   * @example await client.fox.nasaNews.extract({ urls: ["https://www.nasa.gov/news/all-news/"], limit: 5 })
   */
  nasaNews: MethodBot<{ "title": string; "articleUrl": string }, { urls: string[] }>;
  "nasa-news": OfficialBots["nasaNews"];
  /**
   * Airbnb stays with listing titles, links, ratings and reviews
   * @see https://fetchfox.ai/bots/fox/airbnb-stays
   * @example await client.fox.airbnbStays.extract({ urls: ["https://www.airbnb.com/s/Paris--France/homes"], limit: 5 })
   */
  airbnbStays: MethodBot<{ "id": string; "title": string; "url": string; "rating": number | null; "reviewsCount": number | null; "thumbnail": string | null }, { urls: string[]; "search": { "locationQueries": Array<string> } }>;
  "airbnb-stays": OfficialBots["airbnbStays"];
  /**
   * AliExpress product search with prices and product images
   * @see https://fetchfox.ai/bots/fox/aliexpress-products
   * @example await client.fox.aliexpressProducts.extract({ urls: ["https://www.aliexpress.com/w/wholesale-keyboard.html"], limit: 5 })
   */
  aliexpressProducts: MethodBot<{ "productId": string; "title": string; "url": string; "priceFormatted": string; "image": string | null }, { urls: string[]; "search": { "keywords": Array<string> } }>;
  "aliexpress-products": OfficialBots["aliexpressProducts"];
  /**
   * Apple App Store ratings, review text, versions and dates
   * @see https://fetchfox.ai/bots/fox/app-store-reviews
   * @example await client.fox.appStoreReviews.extract({ urls: ["https://itunes.apple.com/us/rss/customerreviews/id=389801252/sortby=mostrecent/json"], limit: 5 })
   */
  appStoreReviews: MethodBot<{ "id": string; "title": string; "text": string; "score": number; "version": string | null; "date": string }, { urls: string[]; "apps": { "appIds": Array<string>; "country": string } }>;
  "app-store-reviews": OfficialBots["appStoreReviews"];
  /**
   * arXiv papers by category with titles, authors and PDFs
   * @see https://fetchfox.ai/bots/fox/arxiv-papers
   * @example await client.fox.arxivPapers.extract({ urls: ["https://arxiv.org/list/cs.AI/recent"], limit: 5 })
   */
  arxivPapers: MethodBot<{ "arxivId": string; "title": string; "authors": string; "absUrl": string; "pdfUrl": string }, { urls: string[]; "recent": { "category": string } }>;
  "arxiv-papers": OfficialBots["arxivPapers"];
  /**
   * Ashby job board positions, departments, locations and employment types
   * @see https://fetchfox.ai/bots/fox/ashby-jobs
   * @example await client.fox.ashbyJobs.extract({ urls: ["https://jobs.ashbyhq.com/openai"], limit: 5 })
   */
  ashbyJobs: MethodBot<{ "job_id": string; "company": string; "title": string; "location": string; "department": string | null; "employment_type": string | null; "url": string }, { urls: string[]; "board": { "company": string } }>;
  "ashby-jobs": OfficialBots["ashbyJobs"];
  /**
   * Booking.com hotels with ratings, review counts and addresses
   * @see https://fetchfox.ai/bots/fox/booking-hotels
   * @example await client.fox.bookingHotels.extract({ urls: ["https://www.booking.com/searchresults.html?ss=Paris"], limit: 5 })
   */
  bookingHotels: MethodBot<{ "name": string; "url": string; "rating": number | null; "reviews": number | null; "address": string | null }, { urls: string[]; "destination": { "search": string } }>;
  "booking-hotels": OfficialBots["bookingHotels"];
  /**
   * Craigslist sale listings with asking prices and locations
   * @see https://fetchfox.ai/bots/fox/craigslist-listings
   * @example await client.fox.craigslistListings.extract({ urls: ["https://sfbay.craigslist.org/search/sss?query=bicycle"], limit: 5 })
   */
  craigslistListings: MethodBot<{ "postId": string; "title": string; "url": string; "priceUsd": number | null; "location": string | null }, { urls: string[]; "search": { "region": string; "searchTerm": string } }>;
  "craigslist-listings": OfficialBots["craigslistListings"];
  /**
   * ESPN games with teams, scores, dates and game status
   * @see https://fetchfox.ai/bots/fox/espn-scores
   * @example await client.fox.espnScores.extract({ urls: ["https://www.espn.com/nfl/scoreboard"], limit: 5 })
   */
  espnScores: MethodBot<{ "gameId": string; "league": string; "date": string; "homeTeam": string; "awayTeam": string; "homeScore": string | null; "awayScore": string | null; "status": string }, { urls: string[]; "scoreboard": { "leagues": Array<string> } }>;
  "espn-scores": OfficialBots["espnScores"];
  /**
   * Etsy products with prices, currency and listing links
   * @see https://fetchfox.ai/bots/fox/etsy-products
   * @example await client.fox.etsyProducts.extract({ urls: ["https://www.etsy.com/search?q=notebook"], limit: 5 })
   */
  etsyProducts: MethodBot<{ "listingId": string; "title": string; "url": string; "price": number; "currency": string; "listingRating": number | null }, { urls: string[]; "search": { "queries": Array<string> } }>;
  "etsy-products": OfficialBots["etsyProducts"];
  /**
   * Facebook public page posts with text and engagement counts
   * @see https://fetchfox.ai/bots/fox/facebook-posts
   * @example await client.fox.facebookPosts.extract({ urls: ["https://www.facebook.com/NASA/"], limit: 5 })
   */
  facebookPosts: MethodBot<{ "postId": string; "url": string; "text": string | null; "likes": number | null; "comments": number | null; "shares": number | null }, { urls: string[]; "pages": { "startUrls": Array<string> } }>;
  "facebook-posts": OfficialBots["facebookPosts"];
  /**
   * Google Maps places with addresses, categories and star ratings
   * @see https://fetchfox.ai/bots/fox/google-maps
   * @example await client.fox.googleMaps.extract({ urls: ["https://maps.google.com/maps/search/coffee+near+Seattle"], limit: 5 })
   */
  googleMaps: MethodBot<{ "title": string; "address": string | null; "categoryName": string | null; "totalScore": number | null; "reviewsCount": number | null; "website": string | null; "url": string }, { urls: string[]; "search": { "searchStringsArray": Array<string>; "locationQuery": string } }>;
  "google-maps": OfficialBots["googleMaps"];
  /**
   * Google News headlines, publishers, links and publication dates
   * @see https://fetchfox.ai/bots/fox/google-news
   * @example await client.fox.googleNews.extract({ urls: ["https://news.google.com/rss/search?q=solar+energy&hl=en-US&gl=US&ceid=US:en"], limit: 5 })
   */
  googleNews: MethodBot<{ "title": string; "source": string; "url": string; "publishedAt": string }, { urls: string[]; "search": { "keywords": Array<string> } }>;
  "google-news": OfficialBots["googleNews"];
  /**
   * Google Play app reviews with star scores and dates
   * @see https://fetchfox.ai/bots/fox/google-play-reviews
   * @example await client.fox.googlePlayReviews.extract({ urls: ["https://play.google.com/store/apps/details?id=com.instagram.android&hl=en&gl=US"], limit: 5 })
   */
  googlePlayReviews: MethodBot<{ "id": string; "score": number; "text": string; "date": string; "thumbsUp": number | null }, { urls: string[]; "apps": { "appIds": Array<string>; "country": string; "language": string } }>;
  "google-play-reviews": OfficialBots["googlePlayReviews"];
  /**
   * Google organic search results with titles, URLs and descriptions
   * @see https://fetchfox.ai/bots/fox/google-search
   * @example await client.fox.googleSearch.extract({ urls: ["https://www.google.com/search?q=solar+energy"], limit: 5 })
   */
  googleSearch: MethodBot<{ "title": string; "url": string; "description": string | null }, { urls: string[]; "search": { "queries": string } }>;
  "google-search": OfficialBots["googleSearch"];
  /**
   * Hacker News stories, links, points, authors and comment counts
   * @see https://fetchfox.ai/bots/fox/hacker-news
   * @example await client.fox.hackerNews.extract({ urls: ["https://news.ycombinator.com/"], limit: 5 })
   */
  hackerNews: MethodBot<{ "objectID": string; "title": string; "url": string; "author": string; "points": number; "numComments": number }, { urls: string[]; "search": { "query": string } }>;
  "hacker-news": OfficialBots["hackerNews"];
  /**
   * Instagram public profiles with bios, post counts and followers
   * @see https://fetchfox.ai/bots/fox/instagram-profiles
   * @example await client.fox.instagramProfiles.extract({ urls: ["https://www.instagram.com/nasa/"], limit: 5 })
   */
  instagramProfiles: MethodBot<{ "username": string; "fullName": string | null; "biography": string | null; "followersCount": number; "postsCount": number | null; "url": string }, { urls: string[]; "profiles": { "usernames": Array<string> } }>;
  "instagram-profiles": OfficialBots["instagramProfiles"];
  /**
   * Lever job board listings with locations, departments and employment types
   * @see https://fetchfox.ai/bots/fox/lever-jobs
   * @example await client.fox.leverJobs.extract({ urls: ["https://jobs.lever.co/zoox"], limit: 5 })
   */
  leverJobs: MethodBot<{ "job_id": string; "company": string; "title": string; "location": string; "department": string | null; "employment_type": string | null; "url": string }, { urls: string[]; "board": { "company": string } }>;
  "lever-jobs": OfficialBots["leverJobs"];
  /**
   * LinkedIn jobs with company, location and posting date
   * @see https://fetchfox.ai/bots/fox/linkedin-jobs
   * @example await client.fox.linkedinJobs.extract({ urls: ["https://www.linkedin.com/jobs/search/?keywords=Engineer&location=Seattle"], limit: 5 })
   */
  linkedinJobs: MethodBot<{ "id": string; "title": string; "companyName": string; "location": string; "postedAt": string | null; "link": string }, { urls: string[]; "search": { "keywords": string; "location": string } }>;
  "linkedin-jobs": OfficialBots["linkedinJobs"];
  /**
   * We Work Remotely openings with employers, dates and application links
   * @see https://fetchfox.ai/bots/fox/remote-jobs
   * @example await client.fox.remoteJobs.extract({ urls: ["https://weworkremotely.com/remote-jobs.rss"], limit: 5 })
   */
  remoteJobs: MethodBot<{ "title": string; "company_name": string; "posted_at": string; "source_url": string }, { urls: string[]; "search": { "keywordFilter": string } }>;
  "remote-jobs": OfficialBots["remoteJobs"];
  /**
   * SEC EDGAR filings with company, form, date and document links
   * @see https://fetchfox.ai/bots/fox/sec-filings
   * @example await client.fox.secFilings.extract({ urls: ["https://data.sec.gov/submissions/CIK0000320193.json"], limit: 5 })
   */
  secFilings: MethodBot<{ "companyName": string; "form": string; "filingDate": string; "accessionNumber": string; "filingUrl": string }, { urls: string[]; "companies": { "tickers": Array<string> } }>;
  "sec-filings": OfficialBots["secFilings"];
  /**
   * Spotify public playlist tracks with artists and durations
   * @see https://fetchfox.ai/bots/fox/spotify-tracks
   * @example await client.fox.spotifyTracks.extract({ urls: ["https://open.spotify.com/playlist/37i9dQZEVXbMDoHDwVN2tF"], limit: 5 })
   */
  spotifyTracks: MethodBot<{ "trackId": string; "title": string; "artists": string; "url": string; "durationFormatted": string | null }, { urls: string[]; "playlists": { "urlsList": Array<string> } }>;
  "spotify-tracks": OfficialBots["spotifyTracks"];
  /**
   * Stepstone Germany job listings with employers and locations
   * @see https://fetchfox.ai/bots/fox/stepstone-jobs
   * @example await client.fox.stepstoneJobs.extract({ urls: ["https://www.stepstone.de/jobs/software-engineer/in-berlin"], limit: 5 })
   */
  stepstoneJobs: MethodBot<{ "id": string; "title": string; "company": string; "location": string; "url": string; "datePosted": string | null }, { urls: string[]; "search": { "keywords": string; "location": string } }>;
  "stepstone-jobs": OfficialBots["stepstoneJobs"];
  /**
   * Public Telegram channel posts with text, dates and views
   * @see https://fetchfox.ai/bots/fox/telegram-posts
   * @example await client.fox.telegramPosts.extract({ urls: ["https://t.me/s/telegram"], limit: 5 })
   */
  telegramPosts: MethodBot<{ "messageId": string; "channelUsername": string; "url": string; "date": string; "text": string | null; "views": number | null }, { urls: string[]; "channels": { "channels": Array<string> } }>;
  "telegram-posts": OfficialBots["telegramPosts"];
  /**
   * TikTok video captions, views, likes, comments and shares
   * @see https://fetchfox.ai/bots/fox/tiktok-videos
   * @example await client.fox.tiktokVideos.extract({ urls: ["https://www.tiktok.com/@nasa/video/7665075736742530317"], limit: 5 })
   */
  tiktokVideos: MethodBot<{ "id": string; "text": string | null; "webVideoUrl": string; "playCount": number; "diggCount": number | null; "commentCount": number | null; "shareCount": number | null }, { urls: string[]; "videos": { "postURLs": Array<string> } }>;
  "tiktok-videos": OfficialBots["tiktokVideos"];
  /**
   * Tripadvisor hotel reviews with ratings and publication dates
   * @see https://fetchfox.ai/bots/fox/tripadvisor-reviews
   * @example await client.fox.tripadvisorReviews.extract({ urls: ["https://www.tripadvisor.com/Hotel_Review-g60763-d208453-Reviews-Hilton_New_York_Times_Square-New_York_City_New_York.html"], limit: 5 })
   */
  tripadvisorReviews: MethodBot<{ "id": string; "title": string | null; "rating": number; "text": string; "publishedDate": string | null }, { urls: string[]; "hotels": { "startUrls": Array<string> } }>;
  "tripadvisor-reviews": OfficialBots["tripadvisorReviews"];
  /**
   * X (twitter) posts, profile timelines and replies with text, authors, views, likes and repost counts
   * @see https://fetchfox.ai/bots/fox/x-twitter
   * @example await client.fox.xTwitter.extract({ urls: ["https://x.com/NASA"], limit: 5 })
   */
  xTwitter: MethodBot<{ "id": string; "url": string; "text": string; "likeCount": number; "retweetCount": number; "replyCount": number; "authorId": string | null; "authorHandle": string | null; "authorName": string | null; "createdAtMs": number | null; "quoteCount": number | null; "bookmarkCount": number | null; "viewCount": number | null; "lang": string | null }, { urls: string[]; "profiles": { "twitterHandles": Array<string> }; "post": { "id": string }; "replies": { "id": string } }>;
  "x-twitter": OfficialBots["xTwitter"];
  /**
   * Yahoo Finance stock quotes, currency, volume and previous close
   * @see https://fetchfox.ai/bots/fox/yahoo-finance
   * @example await client.fox.yahooFinance.extract({ urls: ["https://finance.yahoo.com/quote/AAPL/"], limit: 5 })
   */
  yahooFinance: MethodBot<{ "symbol": string; "shortName": string; "currency": string; "regularMarketPrice": number; "regularMarketPreviousClose": number | null; "regularMarketVolume": number | null }, { urls: string[]; "quotes": { "symbols": Array<string> } }>;
  "yahoo-finance": OfficialBots["yahooFinance"];
  /**
   * YouTube search videos with channels, views and durations
   * @see https://fetchfox.ai/bots/fox/youtube-videos
   * @example await client.fox.youtubeVideos.extract({ urls: ["https://www.youtube.com/results?search_query=solar+energy"], limit: 5 })
   */
  youtubeVideos: MethodBot<{ "id": string; "title": string; "channelName": string; "url": string; "viewCount": number | null; "duration": string | null }, { urls: string[]; "search": { "searchQueries": Array<string> } }>;
  "youtube-videos": OfficialBots["youtubeVideos"];
  /**
   * Reddit subreddit profiles with descriptions, weekly activity and creation dates
   * @see https://fetchfox.ai/bots/fox/reddit-subreddits
   * @example await client.fox.redditSubreddits.extract({ urls: ["https://www.reddit.com/r/pics/about/"], limit: 5 })
   */
  redditSubreddits: MethodBot<{ "id": string; "name": string; "displayName": string | null; "description": string | null; "weeklyActiveUsers": number | null; "weeklyContributions": number | null; "createdAtMs": number | null; "nsfw": boolean | null }, { urls: string[]; "subreddit": { "subreddit": string } }>;
  "reddit-subreddits": OfficialBots["redditSubreddits"];
  /**
   * X (twitter) user profiles with handles, bios, verification and follower counts
   * @see https://fetchfox.ai/bots/fox/x-twitter-users
   * @example await client.fox.xTwitterUsers.extract({ urls: ["https://x.com/NASA"], limit: 5 })
   */
  xTwitterUsers: MethodBot<{ "id": string; "username": string; "name": string; "description": string | null; "location": string | null; "url": string | null; "followers": number | null; "following": number | null; "verified": boolean | null; "profilePicture": string | null }, { urls: string[]; "profile": { "handle": string } }>;
  "x-twitter-users": OfficialBots["xTwitterUsers"];
  /**
   * X (twitter) trending topics worldwide or by location, with search links and reported post volume
   * @see https://fetchfox.ai/bots/fox/x-twitter-trends
   * @example await client.fox.xTwitterTrends.extract({ urls: ["https://x.com/explore/tabs/trending"], limit: 5 })
   */
  xTwitterTrends: MethodBot<{ "id": string; "name": string; "query": string | null; "url": string; "tweetVolume": number | null; "woeid": number }, { urls: string[]; "trends": { "woeid"?: number } }>;
  "x-twitter-trends": OfficialBots["xTwitterTrends"];
  /**
   * X (twitter) locations available for trends, with country codes and WOEID location identifiers
   * @see https://fetchfox.ai/bots/fox/x-twitter-trend-locations
   * @example await client.fox.xTwitterTrendLocations.extract({ urls: ["https://x.com/explore/tabs/trending"], limit: 5 })
   */
  xTwitterTrendLocations: MethodBot<{ "id": string; "name": string; "woeid": number; "country": string | null; "countryCode": string | null; "url": string | null }, { urls: string[]; "locations": {  } }>;
  "x-twitter-trend-locations": OfficialBots["xTwitterTrendLocations"];
  "x-posts": OfficialBots["x-twitter"];
  "xPosts": OfficialBots["x-twitter"];
  "reddit-posts": OfficialBots["reddit"];
  "redditPosts": OfficialBots["reddit"];
};
