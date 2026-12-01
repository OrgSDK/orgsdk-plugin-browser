import type { SafeFunction } from "@orgsdk/plugins";
import {
	type PdfMargin,
	type PdfPageFormat,
	renderHtmlToPdf,
} from "./browser-renderer";

export const moduleDescription = "Generate PDF documents from HTML content";

export interface GeneratePdfOptions {
	format?: PdfPageFormat;
	landscape?: boolean;
	margin?: PdfMargin;
	filename?: string;
}

export interface GeneratePdfResult {
	base64: string;
	sizeBytes: number;
	filename: string;
}

function encodeBase64(bytes: Uint8Array): string {
	return Buffer.from(bytes).toString("base64");
}

export const safeFunctions: SafeFunction[] = [
	{
		name: "generatePdf",
		handler: async ({
			html,
			options,
		}: {
			html: string;
			options?: GeneratePdfOptions;
		}): Promise<GeneratePdfResult> => {
			const { bytes, sizeBytes } = await renderHtmlToPdf(html, options);
			return {
				base64: encodeBase64(bytes),
				sizeBytes,
				filename: options?.filename ?? `document-${Date.now()}.pdf`,
			};
		},
		description:
			"Generate a PDF from HTML content using headless Chromium. Returns base64-encoded PDF bytes.",
		returnType:
			"Promise<{ base64: string; sizeBytes: number; filename: string }>",
		parameters: [
			{ name: "html", type: "string" },
			{
				name: "options",
				type: '{ format?: "A4" | "Letter"; landscape?: boolean; margin?: { top?: string; right?: string; bottom?: string; left?: string }; filename?: string }',
			},
		],
		metadata: {
			category: "browser",
			tags: ["io"],
			version: "1.1.2",
			relatedTo: ["parsePdf", "sendMessageWithAttachment", "upsertArtifact"],
		},
		docs: {
			summary:
				"Generate a PDF document from HTML content. Uses headless Chromium via Playwright to render the HTML and produce a PDF. Returns base64-encoded bytes suitable for storing as an artifact or attaching to an email. JavaScript is disabled and all external/resource requests are blocked — only inline styles and data:/blob: images load.",
			parameters: [
				{
					name: "html",
					type: "string",
					description:
						"Full HTML content to render as a PDF. Inline CSS and tables are supported; images must be embedded as data URIs.",
					example:
						'"<html><body><h1>Invoice #1001</h1><table>...</table></body></html>"',
				},
				{
					name: "options",
					type: "object",
					description: "Optional PDF generation settings.",
					example:
						'{ format: "A4", landscape: false, filename: "invoice-1001.pdf" }',
				},
			],
			returns: {
				type: "Promise<{ base64: string; sizeBytes: number; filename: string }>",
				description:
					"Base64-encoded PDF bytes, file size in bytes, and the filename (auto-generated if not provided).",
				example:
					'{ base64: "JVBERi0xLjQK...", sizeBytes: 45230, filename: "invoice-1001.pdf" }',
			},
			examples: [
				{
					title: "Generate a printable invoice",
					code: `// Build a sample invoice with the Browser plugin.
const pdf = await browser.generatePdf({
  html: "<h1>Invoice #1042</h1><p>Total: $120</p>",
  options: { filename: "invoice-1042.pdf" },
});

// Return a small receipt with the file name and size.
return { filename: pdf.filename, sizeBytes: pdf.sizeBytes };`,
					description:
						"Turn a sample invoice into a PDF and check its file name and size",
				},
			],
			caveats: [
				"JavaScript is disabled — <script> tags and inline event handlers do not execute.",
				"All external resource requests (http, https, file, fonts, remote images) are blocked. Embed images and fonts as data URIs.",
				"Renders are serialized (one at a time per process) and capped at a 30s render timeout.",
			],
			seeAlso: ["parsePdf", "sendMessageWithAttachment", "upsertArtifact"],
		},
	},
];
