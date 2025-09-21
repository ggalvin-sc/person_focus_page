# Person Focus Dashboard

A comprehensive legal review dashboard that compiles all information about a specific person from legal document data, including emails, documents, and attachments.

## Features

### Data Processing
- **Person-Centric View**: Aggregates all documents, emails, and communications for a specific person
- **Smart Filtering**: Identifies person involvement through custodian, sender, recipient, CC, BCC, and author fields
- **Priority Scoring**: Automatically calculates document importance based on:
  - Confidentiality level (Confidential, Privileged, Restricted)
  - Document type and content keywords
  - Recency of documents
  - Strategic importance indicators

### Dashboard Components

#### Person Profile Header
- Person avatar and basic information
- Custodian ID generation
- Active status indicator
- Last review date tracking
- Quick edit profile access

#### Statistics Overview
- **Total Documents**: Count of all documents associated with the person
- **Emails**: Dedicated email count and analysis
- **Attachments**: Separate tracking of attached files
- **Date Range**: Automatic calculation of document timeline span

#### Document Priority Scoring
- **Hot Documents**: High-priority items (score ≥80) - typically confidential, recent, or strategically important
- **Medium Documents**: Moderate-priority items (score 50-79) - important but less critical
- **Cold Documents**: Low-priority items (score <50) - routine correspondence and administrative documents

#### Review Management
- **Review Questions**: Structured questions based on document analysis
- **Review Notes**: Collaborative note-taking with timestamps and attribution
- **Activity Timeline**: Chronological tracking of review activities

#### Quick Actions
- **Export Documents**: CSV export of all person-related documents
- **Mark for Review**: Flag person for further investigation
- **Share Profile**: Generate shareable profile links
- **Generate Report**: Create comprehensive person analysis reports

## Technical Implementation

### Data Structure Support
The system processes the following CSV data fields:
- `BegBates`, `EndBates` - Document control numbers
- `BegAttach`, `EndAttach` - Attachment ranges
- `Custodian`, `DuplicateCustodian` - Document custodians
- `From`, `To`, `CC`, `BCC` - Email participants
- `Subject`, `Title` - Document titles and subjects
- `DateSent`, `DateCreated`, `DateLastModified` - Temporal information
- `FileName`, `FileType`, `FileExtension` - File metadata
- `ESIType` - Electronic evidence classification
- `author` - Document author
- `Confidentiality` - Privilege and sensitivity levels
- `Hash`, `nativelink` - Technical identifiers
- `FullText` - Document content for searching
- `DeDuplicatedPath` - File system locations

### Styling Integration
- **CaseDoXX Brand Colors**:
  - Primary Blue: `rgb(18, 16, 180)`
  - Alert Red: `rgb(208, 14, 23)`
  - Success Green: `rgb(10, 136, 82)`
- **Consistent Typography**: Inter font family for modern, professional appearance
- **Responsive Design**: Mobile-friendly grid layout
- **Accessibility**: WCAG compliant color contrasts and keyboard navigation

### Architecture
- **Modular JavaScript**: Object-oriented approach with clear separation of concerns
- **Event-Driven**: Responsive user interactions with proper event handling
- **Data Processing**: Efficient filtering, sorting, and aggregation algorithms
- **Export Capabilities**: CSV generation and download functionality

## Usage

### Loading Data
```javascript
// Load person data from CSV
const csvData = [/* your CSV data array */];
const personIdentifier = 'John Mitchell'; // or email address

window.personDashboard.loadPersonData(csvData, personIdentifier);
```

### API Methods
- `processDataForPerson(csvData, personIdentifier)` - Process raw CSV data for a specific person
- `calculatePriorityScoring(documents)` - Calculate document priority scores
- `exportDocuments()` - Export person's documents to CSV
- `saveNotes()` - Save review notes with timestamps

## Browser Support
- Modern browsers with ES6+ support
- Chrome 60+, Firefox 55+, Safari 12+, Edge 79+

## Installation
1. Clone or download the project files
2. Open `index.html` in a web browser
3. The dashboard will load with sample data for demonstration

## Customization
- Modify priority scoring algorithms in `calculateDocumentScore()`
- Adjust color scheme in CSS variables
- Add custom data fields by extending the data processing functions
- Integrate with backend APIs by modifying the data loading methods

## Security Considerations
- All user input is sanitized through `sanitizeHtml()`
- No external dependencies beyond Google Fonts
- Client-side only processing - no data transmission
- CSV export uses secure blob generation