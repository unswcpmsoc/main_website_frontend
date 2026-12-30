// Every executive team, the latest first, as the School of Mathematics and Statistics lists them:
// https://www.unsw.edu.au/science/our-schools/maths/student-life-resources/student-societies/cpmsoc
// The subcommittees are as members remember them: 2022 is incomplete, and the other years are still to be added.
import photo2021 from '$lib/assets/executives/2021.webp';
import photo2022 from '$lib/assets/executives/2022.webp';
import photo2023 from '$lib/assets/executives/2023.webp';
import photo2024 from '$lib/assets/executives/2024.webp';
import photo2025 from '$lib/assets/executives/2025.webp';
import photo2026 from '$lib/assets/executives/2026.webp';

/** A role and everyone who held it. */
type Role = [role: string, people: string[]];
export interface Team { year: number; executive: Role[]; directors: Role[]; subcommittee?: Role[]; photo: string; alt: string }

export const teams: Team[] = [
	{
		year: 2026,
		photo: photo2026,
		alt: "The 2026 team on a lawn in front of a ring-shaped sculpture",
		executive: [
			['Co-Presidents', ['Esther Djaidiguna', 'Freddie Lu']],
			['Secretary', ['Jerry Li']],
			['Treasurer', ['Alex Gao']],
			['Arc Delegate', ['Cali Tsoi']],
			['Welfare Officer', ['Andrea Kuchuk']]
		],
		directors: [
			['Programming', ['Austin Song', 'Susan He']],
			['Mathematics', ['Brendan Mabbutt', 'Kevin Du']],
			['Competitions', ['Naman Doshi', 'Joshua Li']],
			['Socials', ['Jackson Wang', 'Andy Huang', 'Zitian Qin']],
			['Marketing', ['Alexander Clancy', 'Natalie Chen', 'Selina Li']],
			['Careers', ['Laith Alani', 'Inuka Amaratunga']],
			['Infrastructure', ['Patrick', 'Oscar Pritchard']]
		]
	},
	{
		year: 2025,
		photo: photo2025,
		alt: "The 2025 team sitting on steps with the society banner",
		executive: [
			['Co-Presidents', ['Andrea Kuchuk', 'Kyle Zhang']],
			['Secretary', ['Bryn Schwarzl']],
			['Treasurer', ['Alex Gao']],
			['Arc Delegate', ['Andy Huang']],
			['Welfare Officer', ['Dragon Fan']]
		],
		directors: [
			['Programming', ['Yiheng You', 'Bharat Singla']],
			['Mathematics', ['Smit Shilpatul', 'Juan Lucas Callo']],
			['Competitions', ['Frank Zhang', 'Jerry Li']],
			['Socials', ['Cali Tsoi', 'Jack Rao']],
			['Marketing', ['Esther Djaidiguna']],
			['Creative', ['Larissa Yip']],
			['Careers', ['Freddie Lu', 'Kate Law']],
			['Infrastructure', ['Isaac Kim', 'Fritz Rehde']]
		]
	},
	{
		year: 2024,
		photo: photo2024,
		alt: "The 2024 team on a lawn with the society banner",
		executive: [
			['Co-Presidents', ['Frank Zhang', 'Larissa Yip']],
			['Secretary', ['Jessica Xu']],
			['Treasurer', ['Ryan Ong']],
			['Arc Delegate', ['Andy Huang']],
			['Grievance, EDI Officer', ['Auston Yang']]
		],
		directors: [
			['Programming', ['Freddie Lu', 'Kyle Zhang']],
			['Mathematics', ['Otto Dominique Ohis', 'Smit Shilpatul']],
			['Competitions', ['Ashley Clayton', 'Isaiah Iliffe']],
			['Socials', ['Andrea Kuchuk', 'Mingyuan Xu', 'Owen Ni']],
			['Marketing', ['Kaelan Nah', 'Zhenyu Shen', 'Zitian Qin']],
			['Careers', ['Robbie Parton', 'Alice Shang']],
			['Infrastructure', ['Cyril Vivek Subramanian']]
		]
	},
	{
		year: 2023,
		photo: photo2023,
		alt: "The 2023 team on a lawn with the society banner, seen from above",
		executive: [
			['Co-Presidents', ['Ryan Ong', 'Isaiah Iliffe']],
			['Secretary', ['Gordon Ye']],
			['Treasurer', ['Jessica Xu']],
			['Arc Delegate', ['Joseph Luo']],
			['Grievance Officer', ['William Gong']],
			['Equity, Diversity and Inclusion Officer', ['Sarthak Sahoo']]
		],
		directors: [
			['Programming', ['Ameya Deshpande', 'Laeeque Jamdar']],
			['Mathematics', ['Cyril Subramanian', 'Zac Petersen']],
			['Publications', ['David Zhou', 'George Kwong', 'Patrick Moore']],
			['Marketing', ['Anna Cheung', 'Belinda Wang', 'Larissa Yip']],
			['Infrastructure', ['Evan Williams', 'Lewis Cullen']],
			['Socials', ['Frank Zhang', 'Oden Petersen']],
			['Careers', ['Waleed Shahid', 'Sean Sun']]
		],
		subcommittee: [
			['Programming', ['Nam Duong', 'Wayne Sun', 'Jasmin Wu', 'Belgutei Byambadorj', 'Jiefu Lu', 'Sai Nair']],
			['Mathematics', ['David Chen', 'Haibing Wang', 'Smit Shilpatul']],
			['Publications', ['Terry Luo', 'Ilha Jung', 'Jess Xu', 'Matthew Lim', 'Jackie Wu']],
			['Marketing', ['Thomas Chen', 'Abigail Carungay', 'Zitian Qin']],
			['Infrastructure', ['Zhi Qi']],
			['Socials', ['Andy Huang', 'Luke Prior', 'Auston Yang', 'Owen Ni', 'Namsemi Limbu']],
			['Careers', ['Robert Parton', 'Jack Liu']]
		]
	},
	{
		year: 2022,
		photo: photo2022,
		alt: "The 2022 team in a classroom in front of the society's logo",
		executive: [
			['President', ['Angus Ritossa']],
			['Vice President', ['Isaiah Iliffe']],
			['Secretary & Arc Delegate', ['Joseph Luo']],
			['Treasurer', ['Matthew Winfred']],
			['Grievance Officer', ['Oden Petersen']]
		],
		directors: [
			['Mathematics', ['Gordon Ye', 'Sarthak Sahoo']],
			['Programming', ['Patrick Moore', 'Ryan Ong']],
			['Events', ['Jessica Xu', 'William Gong']]
		],
		subcommittee: [
			['Mathematics', ['Frank Zhang', 'Jordan Huang', 'Yasiru Jayasooriya', 'Haibing Wang']],
			['Programming', ['Zhi Qi', 'David Zhou', 'Arishi Mittal', 'Kushagra Javeri', 'Pensen Mao', 'Sona Reddy']],
			['Marketing', ['Larissa Yip', 'Anna Cheung']],
			['Events', ['Namsemi Limbu', 'Olivia Wang']]
		]
	},
	{
		year: 2021,
		photo: photo2021,
		alt: "CPMSoc members listening to a speaker in a classroom in 2021",
		executive: [
			['President', ['Jeffrey Yang']],
			['Vice President', ['Dallas Yan']],
			['Treasurer', ['Tom Nguyen']],
			['Secretary', ['Ricky Liu']],
			['Arc Delegate', ['Kevin Zhu']],
			['Grievance Officer', ['Nathan Lee']]
		],
		directors: [
			['Education', ['Isaiah Iliffe', 'Joseph Luo', 'Oden Petersen', 'Angus Ritossa']],
			['Marketing', ['Cathy Cam', 'Vithushan Gandhiji']]
		]
	}
];
