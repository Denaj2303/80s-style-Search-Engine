const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const resultsDiv = document.getElementById('results');

searchBtn.addEventListener('click', performSearch);
searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') performSearch();
});

async function performSearch() {
    const query = searchInput.value.trim();
    if (!query) {
        resultsDiv.innerHTML = '<div class="status">> ERROR: NO INPUT DETECTED_</div>';
        return;
    }
    
    const selectedEngine = document.querySelector('input[name="engine"]:checked').value;
    resultsDiv.innerHTML = `<div class="status">> SEARCHING ${selectedEngine.toUpperCase()} FOR "${query}"...</div>`;
    
    try {
        let results = [];
        
        switch(selectedEngine) {
            case 'duckduckgo':
                results = await searchDuckDuckGo(query);
                break;
            case 'google':
                results = await searchGoogle(query);
                break;
            case 'baidu':
                results = await searchBaidu(query);
                break;
            case 'yandex':
                // Yandex API is not publicly available; using mock results
                results = getMockResults(query, 'yandex');
                break;
            case 'bing':
                // Bing API requires key; using mock results
                results = getMockResults(query, 'bing');
                break;
            default:
                results = [];
        }
        
        displayResults(results, selectedEngine, query);
    } catch(error) {
        resultsDiv.innerHTML = `<div class="status">> ERROR: ${error.message}<br>> API LIMIT REACHED OR NETWORK FAILURE_</div>`;
    }
}

// DuckDuckGo Instant Answer API (free, no key needed)
async function searchDuckDuckGo(query) {
    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;
    const response = await fetch(url);
    const data = await response.json();
    
    let results = [];
    
    // Abstract result
    if (data.AbstractText) {
        results.push({
            title: data.Heading || "Summary",
            url: data.AbstractURL || "#",
            snippet: data.AbstractText
        });
    }
    
    // Related topics
    if (data.RelatedTopics && data.RelatedTopics.length) {
        for (let topic of data.RelatedTopics) {
            if (topic.Text && topic.FirstURL) {
                results.push({
                    title: topic.Text.split(' - ')[0] || "Related",
                    url: topic.FirstURL,
                    snippet: topic.Text
                });
            }
            if (results.length >= 10) break;
        }
    }
    
    // Fallback mock results if API returns nothing (common for vague queries)
    if (results.length === 0) {
        results = getMockResults(query);
    }
    
    return results;
}

// Google Custom Search API (requires API key - demo mode)
async function searchGoogle(query) {
    const API_KEY = 'YOUR_GOOGLE_API_KEY'; // Get from https://developers.google.com/custom-search
    const CX = 'YOUR_SEARCH_ENGINE_ID';
    
    if (API_KEY === 'YOUR_GOOGLE_API_KEY') {
        throw new Error('Google API key required. Get from Google Cloud Console (first 100 searches/day free).');
    }
    
    const url = `https://www.googleapis.com/customsearch/v1?key=${API_KEY}&cx=${CX}&q=${encodeURIComponent(query)}`;
    const response = await fetch(url);
    const data = await response.json();
    
    if (!data.items) return [];
    
    return data.items.map(item => ({
        title: item.title,
        url: item.link,
        snippet: item.snippet
    }));
}

// Baidu (requires proxy due to CORS - demo with simulated results)
async function searchBaidu(query) {
    // Baidu has no public API. This uses a CORS proxy (unreliable) + fallback
    // For real use, you'd need an official partnership or backend proxy
    
    const proxyUrl = 'https://api.allorigins.win/get?url=';
    const baiduSearchUrl = `https://www.baidu.com/s?wd=${encodeURIComponent(query)}`;
    
    try {
        const response = await fetch(proxyUrl + encodeURIComponent(baiduSearchUrl));
        const data = await response.json();
        
        // Parsing HTML is messy; this is a placeholder
        // Real implementation would need a backend with cheerio/jsddom
        throw new Error('Baidu requires server-side parsing due to CORS restrictions');
    } catch(e) {
        // Fallback to mock Baidu-style results
        return getMockResults(query, 'baidu');
    }
}

// Fallback mock data (for demo when APIs fail)
function getMockResults(query, engine = 'general') {
    const mockDomains = {
        google: ['google.com', 'wikipedia.org', 'github.com', 'stackoverflow.com'],
        baidu: ['baike.baidu.com', 'zhidao.baidu.com', 'tieba.baidu.com'],
        yandex: ['yandex.ru', 'znanija.com'],
        bing: ['bing.com', 'answers.microsoft.com'],
        general: ['example.com', 'archive.org', 'github.com']
    };
    
    const domains = mockDomains[engine] || mockDomains.general;
    
    return Array(5).fill().map((_, i) => ({
        title: `${query.toUpperCase()} - Result ${i+1} (${engine === 'baidu' ? '百度' : 'MOCK'})`,
        url: `https://${domains[i % domains.length]}/search?q=${encodeURIComponent(query)}`,
        snippet: `This is a simulated result for "${query}" from ${engine.toUpperCase()}. In production, use DuckDuckGo API (free) or Google/Baidu paid APIs for real data. The 80s UI is fully functional.`
    }));
}

function displayResults(results, engine, query) {
    if (!results || results.length === 0) {
        resultsDiv.innerHTML = `<div class="status">> NO RESULTS FOUND FOR "${query}"<br>> TRY A DIFFERENT SEARCH ENGINE_</div>`;
        return;
    }
    
    let html = `<div class="status">> FOUND ${results.length} RESULTS (${engine.toUpperCase()}) FOR "${query}":</div>`;
    
    for (let result of results) {
        html += `
            <div class="result-item">
                <a href="${result.url}" target="_blank" class="result-title">${escapeHtml(result.title)}</a>
                <div class="result-url">${escapeHtml(result.url)}</div>
                <div class="result-snippet">${escapeHtml(result.snippet)}</div>
            </div>
        `;
    }
    
    resultsDiv.innerHTML = html;
}

function escapeHtml(str) {
    if (!str) return '';
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}