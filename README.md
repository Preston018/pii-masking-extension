# Privacy Scrubber

Privacy Scrubber is a Chrome extension that detects and redacts sensitive information directly on web pages. It helps users protect personal data such as emails, phone numbers, and names while browsing.

## Features

Email detection and redaction using pattern matching  
Phone number detection across common formats  
Name detection using a hybrid approach with pattern matching and dataset validation  
Supports multiple name formats including first last, last first, and hyphenated names  
Works on dynamically updated pages using live DOM observation  
Toggle control for enabling or disabling each data type  

## How It Works

The extension follows a multi step pipeline:

Regex scanning identifies candidate text that may contain sensitive information  
Normalization standardizes text formatting for reliable comparison  
Set based validation checks names against curated first and last name datasets  
A scoring system evaluates whether a match is likely a real name  
Text is replaced only if it passes the confidence threshold  

This approach reduces false positives while maintaining strong detection coverage.

## Name Detection Logic

Names are not detected using regex alone. Instead, the system:

Splits matched text into components  
Checks combinations such as first last and last first  
Supports middle names and multi part names  
Handles comma separated formats like last, first  
Uses a scoring system to determine confidence before redacting  

## Tech Stack

JavaScript  
Chrome Extensions API  
DOM TreeWalker for efficient text traversal  
MutationObserver for handling dynamic page updates  

## File Structure

manifest.json defines extension configuration and permissions  
popup.html provides the user interface  
popup.js handles user interactions and messaging  
content.js performs all detection and redaction logic  
data folder contains first and last name datasets  

## Installation

1. Clone or download this repository  
2. Open Chrome and go to chrome://extensions  
3. Enable Developer Mode  
4. Click Load unpacked  
5. Select the project folder  

## Usage

Click the extension icon  
Enable Privacy Mode  
Select which types of data to hide  
Browse normally and the extension will redact sensitive information in real time  

## Limitations

Name detection is heuristic based and may not be perfect  
Accuracy depends on the quality of the name datasets  
Very short or ambiguous names may not always be detected  

## Future Improvements

Add highlight mode instead of replacing text  
Add redaction counters to show how many items were detected  
Allow users to customize name lists  
Add strict and aggressive detection modes  

## Author

Preston Hung-Lashley
