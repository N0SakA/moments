export function stripHtml(html: string): string {
 if (!html) return '';
 // Create a new div element
 const temporalDivElement = document.createElement("div");
 // Set the HTML content with the provied
 temporalDivElement.innerHTML = html;
 // Retrieve the text property of the element (cross-browser support)
 const text = temporalDivElement.textContent || temporalDivElement.innerText || "";
 // Return the text with normalized whitespace
 return text.replace(/\s+/g, ' ').trim();
}
