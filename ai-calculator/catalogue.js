// Editorial seed data. Each provider entry describes only its listed Australian deployment.
const providers = {
  micron21: {
    name: 'Micron21', country: 'AU', location: 'Melbourne', ownership: 'au',
    offering: 'Dedicated cloud instances for self-managed inference.',
    ownershipNote: 'Micron21 reports 100% Australian ownership and operation.',
    source: 'https://www.micron21.com/',
  },
  firmus: {
    name: 'Firmus', country: 'AU', location: 'Australia', ownership: 'pending',
    offering: 'Cloud instances and dedicated capacity for larger deployments.',
    ownershipNote: 'Firmus reports Australian operations and incorporation. Ultimate Australian ownership or control is unverified in this catalogue.',
    source: 'https://firmus.co/infrastructure/southgate/project-southgate-faqs',
  },
  navigate: {
    name: 'Navigate', country: 'AU', location: 'Sydney / Melbourne', ownership: 'pending',
    offering: 'On-demand nodes, reserved capacity and private deployments.',
    ownershipNote: 'Navigate reports Australian headquarters and local capacity. Ultimate Australian ownership or control is unverified in this catalogue.',
    source: 'https://navigate.network/',
  },
  amaze: {
    name: 'Amaze', country: 'AU', location: 'Sydney / Melbourne', ownership: 'au',
    offering: 'Managed model APIs and reserved compute.',
    ownershipNote: 'Amaze describes its local infrastructure as Australian-owned and Australian-controlled.',
    source: 'https://www.amaze.au/solutions/sovereign-ai/',
  },
  aws: {
    name: 'AWS', country: 'AU', location: 'Sydney', ownership: 'foreign',
    offering: 'Self-managed compute via EC2.',
    ownershipNote: 'This sample uses Amazon EC2 in Sydney. AWS is US-owned.',
    source: 'https://docs.aws.amazon.com/ec2/latest/instancetypes/ec2-instance-regions.html',
  },
  azure: {
    name: 'Azure', country: 'AU', location: 'Sydney', ownership: 'foreign',
    offering: 'Self-managed compute via Azure Virtual Machines.',
    ownershipNote: 'This sample uses Microsoft Azure Australia East. Microsoft is US-owned.',
    source: 'https://learn.microsoft.com/en-us/azure/reliability/regions-list',
  },
  google: {
    name: 'Google Cloud', country: 'AU', location: 'Sydney', ownership: 'foreign',
    offering: 'Self-managed compute via Compute Engine.',
    ownershipNote: 'This sample uses Google Compute Engine in Sydney. Google is US-owned.',
    source: 'https://docs.cloud.google.com/compute/docs/regions-zones/gpu-regions-zones',
  },
  resetdata: {
    name: 'ResetData', country: 'AU', location: 'Melbourne', ownership: 'au',
    offering: 'Serverless model API and dedicated deployments by enquiry.',
    source: 'https://docs.resetdata.ai/get-started/introduction/',
    ownershipSource: 'https://resetdata.com.au/ai-factories',
  },
  serversaustralia: {
    name: 'Servers Australia', country: 'AU', location: 'Australia', ownership: 'au',
    offering: 'Custom dedicated servers for AI workloads.',
    source: 'https://www.serversaustralia.com.au/products-services/dedicated-servers/gpu-dedicated-servers',
    ownershipSource: 'https://www.serversaustralia.com.au/products-services',
  },
  macquarie: {
    name: 'Macquarie Cloud Services', country: 'AU', location: 'Australia', ownership: 'au',
    offering: 'Managed private cloud and dedicated AI infrastructure.',
    source: 'https://www.macquariecloudservices.com/cloud-services/managed-private-cloud/',
    ownershipSource: 'https://www.macquariecloudservices.com/why-us/our-partners/',
  },
  vault: {
    name: 'Vault Cloud', country: 'AU', location: 'Australia', ownership: 'au',
    offering: 'Secure inference infrastructure for government and regulated industries.',
    source: 'https://vaultcloud.com.au/',
    ownershipSource: 'https://vaultcloud.com.au/why-vault/',
  },
  scaile: {
    name: 'Scaile by xAmplify', country: 'AU', location: 'Australia', ownership: 'au',
    offering: 'Secure infrastructure for model training and inference.',
    source: 'https://scaile.com.au/',
    ownershipSource: 'https://xamplify.com.au/about-us/',
  },
  xinference: {
    name: 'Xinference', country: 'AU', location: 'Australia', ownership: 'pending',
    offering: 'Open-weight models via API, plus dedicated inference by enquiry.',
    ownershipNote: 'Xinference documents Australian inference. Ultimate Australian ownership or control is unverified in this catalogue.',
    source: 'https://xinference.co/model-api.html',
  },
  sharon: {
    name: 'Sharon AI', country: 'AU', location: 'Sydney / Melbourne', ownership: 'pending',
    offering: 'Enterprise AI infrastructure. Its parent is incorporated in Delaware. Ultimate Australian control is unverified.',
    source: 'https://www.sec.gov/Archives/edgar/data/2068385/000182912626000376/sharonaiholdings_s1.htm',
  },
};

// Size labels follow the publisher. memoryGB is a screening floor for the
// stock release, including working headroom; it is not a throughput benchmark.
const runtimeModels = [
  { model: 'GLM-5.3', size: '753B', sizeNote: '~40B active', variant: 'GLM-5.3', memoryGB: 904, stock: 'Z.ai’s default mixed-precision checkpoint (native FP8 where published).', modelSource: 'https://huggingface.co/zai-org/GLM-5.3' },
  { model: 'DeepSeek', size: '32B', variant: 'DeepSeek-R1-Distill-Qwen-32B', memoryGB: 77, stock: 'DeepSeek’s published 32B distilled checkpoint.', modelSource: 'https://huggingface.co/deepseek-ai/DeepSeek-R1-Distill-Qwen-32B' },
  { model: 'DeepSeek', size: '671B', variant: 'DeepSeek-R1', memoryGB: 806, stock: 'DeepSeek’s original mixed-precision checkpoint (native FP8 where published).', modelSource: 'https://huggingface.co/deepseek-ai/DeepSeek-R1' },
  { model: 'GPT-OSS', size: '20B', variant: 'GPT-OSS 20B', memoryGB: 20, stock: 'OpenAI’s stock checkpoint, which ships in its native MXFP4 format.', modelSource: 'https://huggingface.co/openai/gpt-oss-20b' },
  { model: 'GPT-OSS', size: '120B', variant: 'GPT-OSS 120B', memoryGB: 96, stock: 'OpenAI’s stock checkpoint, which ships in its native MXFP4 format.', modelSource: 'https://huggingface.co/openai/gpt-oss-120b' },
  { model: 'Qwen', size: '27B', variant: 'Qwen3.8-27B', memoryGB: 68, stock: 'Qwen’s stock BF16 release. The memory estimate allows for the full checkpoint, including its vision components.', modelSource: 'https://huggingface.co/Qwen/Qwen3.8-27B' },
  { model: 'Qwen', size: '2.4T', sizeNote: '95B active', variant: 'Qwen3.8-2.4T-A95B', memoryGB: 5760, stock: 'Qwen’s stock BF16 release. The weights alone are about 4.8 TB before serving overhead. Check the Qwen3.8-Max licence and request a deployment quote.', modelSource: 'https://huggingface.co/Qwen/Qwen3.8-2.4T-A95B' },
  { model: 'Llama', size: '70B', variant: 'Llama 3.3 70B Instruct', memoryGB: 168, stock: 'Meta’s published checkpoint. Access and licence terms apply.', modelSource: 'https://huggingface.co/meta-llama/Llama-3.3-70B-Instruct' },
  { model: 'Gemma', size: '12B', variant: 'Gemma 3 12B Instruct', memoryGB: 29, stock: 'Google’s published checkpoint. Access and licence terms apply.', modelSource: 'https://huggingface.co/google/gemma-3-12b-it' },
  { model: 'Mistral', size: '24B', variant: 'Mistral Small 3.2', memoryGB: 58, stock: 'Mistral’s published checkpoint.', modelSource: 'https://huggingface.co/mistralai/Mistral-Small-3.2-24B-Instruct-2506' },
];

const micronH200Plans = 'https://www.micron21.com/blog/nvidia-h200-cloud-pricing-in-australia-2026-mcloud-vs-aws-azure-google-cloud-and-neoclouds';
const azureRetailApi = 'https://learn.microsoft.com/en-au/rest/api/cost-management/retail-prices/azure-retail-prices';

const runtimePlans = [
  ...[
    { amount: 4380, units: 1 },
    { amount: 16920, units: 4 },
    { amount: 33640, units: 8 },
  ].map(({ amount, units }) => ({
    provider: 'micron21', memoryGB: 141 * units, billing: 'Reserved',
    rate: { amount, minutes: 43200 }, term: '12 months', commitment: amount * 12,
    source: micronH200Plans, technical: `${units} × NVIDIA H200, 141 GB each.`,
  })),
  {
    provider: 'azure', memoryGB: 94, billing: 'On-demand',
    rate: { amount: 14.383571, minutes: 60 },
    source: azureRetailApi,
    technical: 'Australia East Linux consumption meter for Standard_NC40ads_H100_v5, 1 × 94 GB H100 NVL. Published VM compute rate.',
  },
  {
    provider: 'azure', memoryGB: 188, billing: 'On-demand',
    rate: { amount: 28.767143, minutes: 60 },
    source: azureRetailApi,
    technical: 'Australia East Linux consumption meter for Standard_NC80adis_H100_v5, 2 × 94 GB H100 NVL. Published VM compute rate.',
  },
  {
    provider: 'azure', memoryGB: 1128, billing: 'On-demand',
    rate: { amount: 174.745967, minutes: 60 },
    source: azureRetailApi,
    technical: 'Australia East Linux consumption meter for Standard_ND96isr_H200_v5, 8 × 141 GB H200. Published VM compute rate.',
  },
];

const foundryRegions = 'https://learn.microsoft.com/en-us/azure/foundry/foundry-models/concepts/models-sold-directly-by-azure-region-availability#standardregional';
const foundryPrices = 'https://azure.microsoft.com/en-au/pricing/details/cognitive-services/openai-service/';
const bedrockPrices = 'https://aws.amazon.com/bedrock/pricing/';
const claudePricingBasis = 'https://platform.claude.com/docs/en/about-claude/pricing?v=20261011';

// Bedrock AU Geo estimates apply Anthropic's published geographic premium to
// standard global token rates. Provider billing is authoritative.
const xinferenceRates = 'https://xinference.co/model-api.html';
const resetdataModels = 'https://docs.resetdata.ai/models/recommended/';

const tokenCatalogue = [
  ...[
    { name: 'Haiku 5.5', slug: 'haiku-5-5', input: 0.11, output: 0.55, rateNote: 'Prompts up to 100k tokens' },
    { name: 'Sonnet 5.5', slug: 'sonnet-5-5', input: 2.20, output: 11 },
    { name: 'Opus 5.5', slug: 'opus-5-5', input: 4.40, output: 22 },
    { name: 'Sonnet 5', slug: 'sonnet-5', input: 2.20, output: 11 },
    { name: 'Opus 5', slug: 'opus-5', input: 5.50, output: 27.50 },
    { name: 'Opus 4.8', slug: 'opus-4-8', input: 5.50, output: 27.50 },
  ].map(({ name, slug, input, output, rateNote }) => ({
    id: 'bedrock-' + slug, model: 'Claude', variant: 'Claude ' + name,
    provider: 'aws', service: 'Amazon Bedrock', country: 'AU', location: 'Sydney / Melbourne',
    route: 'Australia Geo profile', deployment: 'au.anthropic.claude-' + slug,
    input, output, rateNote, priceBasis: 'Indicative AU Geo rate',
    source: 'https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-anthropic-claude-' + slug + '.html',
    pricingSource: bedrockPrices, basisSource: claudePricingBasis,
    note: 'Use the Australia Geo profile on the Bedrock Runtime endpoint. AWS documents Sydney and Melbourne as its only inference destinations. The indicative rate uses the standard token price plus Anthropic’s 10% geographic premium. Confirm the current charge in AWS.',
  })),
  ...[
    { model: 'GPT-OSS', variant: 'GPT-OSS 20B', slug: 'openai-gpt-oss-20b', deployment: 'openai.gpt-oss-20b-1:0', input: 0.0721, output: 0.309 },
    { model: 'GPT-OSS', variant: 'GPT-OSS 120B', slug: 'openai-gpt-oss-120b', deployment: 'openai.gpt-oss-120b-1:0', input: 0.1545, output: 0.618 },
    { model: 'DeepSeek', variant: 'DeepSeek V3.2', slug: 'deepseek-deepseek-v3-2', deployment: 'deepseek.v3.2', input: 0.6386, output: 1.9055 },
    { model: 'GLM', variant: 'GLM 5', slug: 'zai-glm-5', deployment: 'zai.glm-5', input: 1.03, output: 3.30 },
    { model: 'Kimi', variant: 'Kimi K2.5', slug: 'moonshot-ai-kimi-k2-5', deployment: 'moonshotai.kimi-k2.5', input: 0.618, output: 3.09 },
  ].map(({ model, variant, slug, deployment, input, output }) => ({
    id: 'bedrock-' + slug, model, variant, deployment, input, output,
    provider: 'aws', service: 'Amazon Bedrock', country: 'AU', location: 'Sydney',
    route: 'In-region Standard', priceBasis: 'Sydney retail list price',
    source: 'https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-' + slug + '.html',
    pricingSource: bedrockPrices,
    note: 'Use the in-region model ID from the Sydney Bedrock Runtime endpoint. Rates are from the Sydney Standard pricing table.',
  })),
  {
    id: 'foundry-gpt-41-mini', model: 'GPT', variant: 'GPT-4.1 mini',
    provider: 'azure', service: 'Azure AI Foundry', country: 'AU', location: 'Australia East (Sydney)',
    route: 'Regional Standard', deployment: 'gpt-4.1-mini · 2025-04-14',
    input: 0.44, output: 1.76, priceBasis: 'Australia East retail list price', basisSource: azureRetailApi,
    source: foundryRegions, pricingSource: foundryPrices,
    note: 'Select the Standard deployment type in Australia East. Microsoft documents Australian regional inference for this model version.',
  },
  {
    id: 'foundry-gpt-4o', model: 'GPT', variant: 'GPT-4o',
    provider: 'azure', service: 'Azure AI Foundry', country: 'AU', location: 'Australia East (Sydney)',
    route: 'Regional Standard', deployment: 'gpt-4o · 2024-11-20',
    input: 2.75, output: 11, priceBasis: 'Australia East retail list price', basisSource: azureRetailApi,
    source: foundryRegions, pricingSource: foundryPrices,
    note: 'Select the Standard deployment type in Australia East. Microsoft documents Australian regional inference for this model version.',
  },
  ...[
    { model: 'GLM-5.3', variant: 'GLM-5.3', input: 1.40, output: 4.40 },
    { model: 'DeepSeek', variant: 'DeepSeek V4.1 Flash', input: 0.30, output: 1.20 },
  ].map((row, index) => ({
    ...row, id: 'xinference-' + index, provider: 'xinference', service: 'Xinference', country: 'AU',
    location: 'Australia', route: 'Australian Model API', deployment: row.variant,
    source: xinferenceRates, pricingSource: xinferenceRates, priceBasis: 'Provider list price',
    note: 'Xinference states that this managed model processes requests in Australian data centres.',
  })),
  ...[
    { model: 'Llama', variant: 'Llama 3.1 8B Instruct', deployment: 'meta/llama-3.1-8b-instruct' },
  ].map((row, index) => ({
    ...row, id: 'resetdata-' + index, provider: 'resetdata', service: 'ResetData', country: 'AU', currency: 'AUD',
    location: 'Australia', route: 'Australian serverless API', source: resetdataModels,
    pricingSource: 'https://docs.resetdata.ai/platform/billing/',
    note: 'ResetData lists this model in its Australian serverless catalogue. Retrieve the current AUD rates from the authenticated model catalogue.',
  })),
];
