export interface LoginPostData {
    email: string;
    password: string;
  }
     
export interface RegisterPostData {
    fullName: any | null | undefined;
    email: string;
    ide: any | null | undefined;
    role: any | null | undefined;
    password: string ;
    phoneNumber: any | null | undefined;
    image: any;
  }
  
export interface User extends RegisterPostData {
    _id: string;
  }

/*** for testing purpose only  *******/
  export interface RegisterPostDataTest {
    
    fullName: string | null | undefined;
    email: string | null | undefined;
    ide: string | null | undefined;
    password: string | null | undefined;
    role: string | null | undefined;
    PhoneNumber: string | null | undefined;
    image: string | null | undefined;

    
  }

   export interface profile {
    
    _id: string;
    fullName: string | null | undefined;
    email: string | null | undefined;
    ide: string | null | undefined;
    password: string ;
    PhoneNumber: string | null | undefined;
    image: any;

    
  }